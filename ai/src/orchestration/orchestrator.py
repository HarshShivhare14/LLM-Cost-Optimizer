"""Orchestrates safety checks, LLM provider calls, and schema validation."""

from __future__ import annotations

import logging

import httpx

from ai.configs.ai_config import AISettings, get_ai_settings
from ai.schemas.intake_schemas import AIIntakeResponse, AIIntakeStatusResponse
from ai.src.providers.llm_client import call_llm_provider
from ai.src.providers.safety_guard import AISafetyError, AISafetyGuard
from ai.src.validation.validator import build_fallback_response, validate_raw_llm_json

logger = logging.getLogger("llm_cost_optimizer.ai.orchestrator")


class AIOrchestrator:
    """Coordinates AI safety limits, provider invocation, and manual fallback."""

    def __init__(
        self,
        settings: AISettings | None = None,
        safety_guard: AISafetyGuard | None = None,
    ) -> None:
        self.settings = settings or get_ai_settings()
        self.safety_guard = safety_guard or AISafetyGuard(
            max_input_chars=self.settings.max_input_chars,
            rate_limit_per_minute=self.settings.rate_limit_per_minute,
            daily_spend_cap_usd=self.settings.daily_spend_cap_usd,
        )

    def get_status(self) -> AIIntakeStatusResponse:
        """Return public AI intake status without exposing API keys."""
        has_key = self.safety_guard.get_server_api_key(self.settings.provider) is not None
        return AIIntakeStatusResponse(
            ai_enabled=self.settings.enabled,
            provider=self.settings.provider,
            has_server_key=has_key,
            daily_spend_cap_usd=self.safety_guard.daily_spend_cap_usd,
            remaining_daily_budget_usd=self.safety_guard.get_remaining_daily_budget(),
            max_input_chars=self.safety_guard.max_input_chars,
        )

    def _invoke_provider(self, description: str, api_key: str) -> str:
        return call_llm_provider(
            provider=self.settings.provider,
            model=self.settings.model,
            description=description,
            api_key=api_key,
            timeout_seconds=self.settings.request_timeout_seconds,
        )

    def parse_raw_json(self, raw_text: str) -> AIIntakeResponse:
        return validate_raw_llm_json(
            raw_text, self.safety_guard.get_remaining_daily_budget()
        )

    def run_intake(self, description: str, client_ip: str = "127.0.0.1") -> AIIntakeResponse:
        """Execute AI workload extraction with safety guards and manual fallback."""
        remaining = self.safety_guard.get_remaining_daily_budget()
        if not self.settings.enabled:
            return build_fallback_response(
                "Plain-English AI intake is disabled. Please enter your workload manually.",
                remaining,
            )

        try:
            self.safety_guard.validate_input_length(description)
            self.safety_guard.check_rate_limit(client_ip)
        except AISafetyError as exc:
            return build_fallback_response(str(exc), self.safety_guard.get_remaining_daily_budget())

        api_key = self.safety_guard.get_server_api_key(self.settings.provider)
        if not api_key:
            return build_fallback_response(
                f"Server API key for '{self.settings.provider}' is not configured. "
                "Please enter your workload manually.",
                self.safety_guard.get_remaining_daily_budget(),
            )

        estimated_call_cost = 0.01
        try:
            self.safety_guard.reserve_spend(estimated_call_cost)
        except AISafetyError as exc:
            return build_fallback_response(str(exc), self.safety_guard.get_remaining_daily_budget())

        try:
            raw_output = self._invoke_provider(description, api_key)
        except httpx.TimeoutException:
            self.safety_guard.record_actual_adjustment(estimated_call_cost, 0.0)
            return build_fallback_response(
                "AI request timed out. Switched to manual workload entry.",
                self.safety_guard.get_remaining_daily_budget(),
            )
        except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
            self.safety_guard.record_actual_adjustment(estimated_call_cost, 0.0)
            logger.warning("AI intake provider error: %s", exc)
            return build_fallback_response(
                "AI service unavailable. Switched to manual workload entry.",
                self.safety_guard.get_remaining_daily_budget(),
            )

        self.safety_guard.record_actual_adjustment(estimated_call_cost, 0.002)
        return self.parse_raw_json(raw_output)

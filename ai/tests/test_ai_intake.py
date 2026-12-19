"""Unit tests for the independent ai/ module (prompts, schemas, validation, safety, fallback)."""

from __future__ import annotations

import sys
from pathlib import Path

import httpx

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai.configs.ai_config import AISettings  # noqa: E402
from ai.src.intake.intake_service import AIIntakeService  # noqa: E402
from ai.src.orchestration.orchestrator import AIOrchestrator  # noqa: E402
from ai.src.providers.safety_guard import AISafetyGuard  # noqa: E402


def test_ai_intake_valid_json_and_missing_fields() -> None:
    service = AIIntakeService()
    valid_raw = """{
      "workloads": [
        {
          "workload_name": "Support Chats",
          "provider": "openai",
          "model_id": "gpt-4o",
          "monthly_requests": 40000,
          "avg_input_tokens": null,
          "avg_output_tokens": null,
          "task_type": "chat",
          "quality_requirement": "good_enough",
          "repeated_prefix_pct": 60,
          "batch_eligible_pct": 0,
          "field_provenance": {
            "provider": "inferred",
            "model_id": "inferred",
            "monthly_requests": "user_provided"
          }
        }
      ]
    }"""
    res = service.parse_raw_llm_json(valid_raw)
    assert res.status == "extracted"
    assert res.requires_user_confirmation is True
    assert len(res.workloads) == 1
    assert res.workloads[0].field_provenance["monthly_requests"] == "user_provided"
    assert res.workloads[0].field_provenance["avg_input_tokens"] == "missing"
    assert "avg_input_tokens" in res.missing_fields_by_workload[0]
    assert "avg_output_tokens" in res.missing_fields_by_workload[0]


def test_ai_intake_invalid_json_and_schema_fallback() -> None:
    service = AIIntakeService()
    invalid_json = service.parse_raw_llm_json("{not valid json")
    assert invalid_json.status == "fallback_to_manual"
    assert invalid_json.workloads == []

    bad_schema = service.parse_raw_llm_json('{"workloads": [{"monthly_requests": -10}]}')
    assert bad_schema.status == "fallback_to_manual"


def test_ai_intake_failure_timeout_and_daily_cap_fallback(monkeypatch) -> None:
    monkeypatch.setenv("OPENAI_API_KEY", "test-key-not-real")
    guard = AISafetyGuard(max_input_chars=500, rate_limit_per_minute=10, daily_spend_cap_usd=0.015)
    orchestrator = AIOrchestrator(settings=AISettings(enabled=True, provider="openai"), safety_guard=guard)
    service = AIIntakeService(orchestrator=orchestrator)

    def raise_timeout(*_args, **_kwargs):
        raise httpx.TimeoutException("timed out")

    monkeypatch.setattr(orchestrator, "_invoke_provider", raise_timeout)
    timeout_res = service.parse_description("40,000 chats monthly", client_ip="10.0.0.1")
    assert timeout_res.status == "fallback_to_manual"
    assert "timed out" in (timeout_res.fallback_reason or "").lower()

    guard.reserve_spend(0.01)
    cap_res = service.parse_description("40,000 chats monthly", client_ip="10.0.0.2")
    assert cap_res.status == "fallback_to_manual"
    assert "cap" in (cap_res.fallback_reason or "").lower()


def test_ai_intake_disabled_or_missing_key_fallback(monkeypatch) -> None:
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    service = AIIntakeService(
        orchestrator=AIOrchestrator(settings=AISettings(enabled=False, provider="openai"))
    )
    disabled_res = service.parse_description("40,000 support chats monthly")
    assert disabled_res.status == "fallback_to_manual"
    assert "disabled" in (disabled_res.fallback_reason or "").lower()

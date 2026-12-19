"""AI safety controls: rate limiting, spend cap enforcement, and server-side key lookup."""

from __future__ import annotations

import os
import threading
import time
from collections import defaultdict, deque
from datetime import date


class AISafetyError(Exception):
    """Raised when an AI safety policy blocks an intake request."""


class AISafetyGuard:
    """Thread-safe guard enforcing input limits, per-IP rate limits, and daily spend cap."""

    def __init__(
        self,
        max_input_chars: int = 2000,
        rate_limit_per_minute: int = 10,
        daily_spend_cap_usd: float = 5.0,
    ) -> None:
        self.max_input_chars = max_input_chars
        self.rate_limit_per_minute = rate_limit_per_minute
        self.daily_spend_cap_usd = daily_spend_cap_usd
        self._lock = threading.Lock()
        self._ip_requests: dict[str, deque[float]] = defaultdict(deque)
        self._spend_date: date = date.today()
        self._daily_spend_usd: float = 0.0

    def _rollover_day_if_needed(self) -> None:
        today = date.today()
        if today != self._spend_date:
            self._spend_date = today
            self._daily_spend_usd = 0.0

    def validate_input_length(self, text: str) -> None:
        if len(text.strip()) == 0:
            raise AISafetyError("Workload description cannot be empty.")
        if len(text) > self.max_input_chars:
            raise AISafetyError(
                f"Input exceeds maximum allowed length of {self.max_input_chars} characters."
            )

    def check_rate_limit(self, client_ip: str) -> None:
        now = time.monotonic()
        window_start = now - 60.0
        with self._lock:
            timestamps = self._ip_requests[client_ip]
            while timestamps and timestamps[0] < window_start:
                timestamps.popleft()
            if len(timestamps) >= self.rate_limit_per_minute:
                raise AISafetyError(
                    f"Rate limit exceeded ({self.rate_limit_per_minute} requests/minute per IP)."
                )
            timestamps.append(now)

    def reserve_spend(self, estimated_cost_usd: float) -> None:
        """Atomically reserve estimated spend against the hard daily cap."""
        with self._lock:
            self._rollover_day_if_needed()
            if self._daily_spend_usd + estimated_cost_usd > self.daily_spend_cap_usd:
                raise AISafetyError(
                    f"Daily AI spend cap of ${self.daily_spend_cap_usd:.2f} reached. "
                    "Switched to manual workload entry."
                )
            self._daily_spend_usd += estimated_cost_usd

    def record_actual_adjustment(self, estimated_cost_usd: float, actual_cost_usd: float) -> None:
        """Adjust daily spend after an API call completes."""
        with self._lock:
            self._rollover_day_if_needed()
            self._daily_spend_usd = max(
                0.0, self._daily_spend_usd - estimated_cost_usd + actual_cost_usd
            )

    def get_remaining_daily_budget(self) -> float:
        with self._lock:
            self._rollover_day_if_needed()
            return round(max(0.0, self.daily_spend_cap_usd - self._daily_spend_usd), 6)

    @staticmethod
    def get_server_api_key(provider: str) -> str | None:
        """Read server-side API key from environment; never expose to frontend."""
        env_map = {
            "openai": "OPENAI_API_KEY",
            "gemini": "GEMINI_API_KEY",
            "google": "GEMINI_API_KEY",
            "anthropic": "ANTHROPIC_API_KEY",
        }
        env_var = env_map.get(provider.lower())
        if not env_var:
            return None
        key = os.getenv(env_var, "").strip()
        return key or None

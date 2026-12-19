"""AI-specific configuration loaded from server-side environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path


def _load_env_files() -> None:
    """Load backend/.env or root .env if python-dotenv is installed."""
    repo_root = Path(__file__).resolve().parents[2]
    candidates = [repo_root / "backend" / ".env", repo_root / ".env"]
    try:
        from dotenv import load_dotenv
    except ImportError:
        return
    for env_path in candidates:
        if env_path.exists():
            load_dotenv(env_path, override=False)


@dataclass(frozen=True)
class AISettings:
    """Configuration for the AI workload intake module."""

    enabled: bool = field(
        default_factory=lambda: os.getenv("AI_INTAKE_ENABLED", "true").lower() == "true"
    )
    provider: str = field(default_factory=lambda: os.getenv("AI_PROVIDER", "openai").lower())
    model: str = field(default_factory=lambda: os.getenv("AI_MODEL", "gpt-4o-mini"))
    max_input_chars: int = field(
        default_factory=lambda: int(os.getenv("AI_MAX_INPUT_CHARS", "2000"))
    )
    request_timeout_seconds: float = field(
        default_factory=lambda: float(os.getenv("AI_REQUEST_TIMEOUT_SECONDS", "15.0"))
    )
    rate_limit_per_minute: int = field(
        default_factory=lambda: int(os.getenv("AI_RATE_LIMIT_PER_MINUTE", "10"))
    )
    daily_spend_cap_usd: float = field(
        default_factory=lambda: float(os.getenv("AI_DAILY_SPEND_CAP_USD", "5.0"))
    )


@lru_cache(maxsize=1)
def get_ai_settings() -> AISettings:
    """Return cached AI settings after loading server-side env files."""
    _load_env_files()
    return AISettings()

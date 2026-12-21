"""Backend configuration and environment management."""

from __future__ import annotations

import os
import sys
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

# Ensure repository root is importable so backend reuses existing src/ modules
BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = BACKEND_DIR.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))


def _load_dotenv_if_present() -> None:
    """Load backend/.env if python-dotenv is available and file exists."""
    env_file = BACKEND_DIR / ".env"
    if not env_file.exists():
        return
    try:
        from dotenv import load_dotenv

        load_dotenv(env_file)
    except ImportError:
        pass


@dataclass(frozen=True)
class Settings:
    """Application settings loaded from environment variables."""

    app_name: str = field(default_factory=lambda: os.getenv("APP_NAME", "LLM Cost Optimizer API"))
    app_version: str = field(default_factory=lambda: os.getenv("APP_VERSION", "0.1.0"))
    environment: str = field(default_factory=lambda: os.getenv("ENVIRONMENT", "development"))
    log_level: str = field(default_factory=lambda: os.getenv("LOG_LEVEL", "INFO"))
    cors_origins: list[str] = field(
        default_factory=lambda: [
            origin.strip()
            for origin in os.getenv(
                "CORS_ORIGINS",
                "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001",
            ).split(",")
            if origin.strip()
        ]
    )
    sqlite_db_path: Path = field(
        default_factory=lambda: _resolve_sqlite_path(os.getenv("SQLITE_DB_PATH", "data/costs.db"))
    )
    routing_config_path: Path = field(
        default_factory=lambda: BACKEND_DIR / "configs" / "routing_config.yaml"
    )
    model_catalog_path: Path = field(
        default_factory=lambda: BACKEND_DIR / "configs" / "model_catalog.yaml"
    )
    database_url: str = field(default_factory=lambda: os.getenv("DATABASE_URL", ""))
    supabase_url: str = field(default_factory=lambda: os.getenv("SUPABASE_URL", ""))
    supabase_service_role_key: str = field(
        default_factory=lambda: os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    )
    resend_api_key: str = field(default_factory=lambda: os.getenv("RESEND_API_KEY", ""))
    resend_from_email: str = field(
        default_factory=lambda: os.getenv("RESEND_FROM_EMAIL", "reports@llmkost.local")
    )
    frontend_base_url: str = field(
        default_factory=lambda: os.getenv("FRONTEND_BASE_URL", "http://localhost:3000").rstrip("/")
    )
    ai_intake_enabled: bool = field(
        default_factory=lambda: os.getenv("AI_INTAKE_ENABLED", "true").lower() == "true"
    )
    ai_provider: str = field(default_factory=lambda: os.getenv("AI_PROVIDER", "openai").lower())
    ai_model: str = field(default_factory=lambda: os.getenv("AI_MODEL", "gpt-4o-mini"))
    ai_max_input_chars: int = field(
        default_factory=lambda: int(os.getenv("AI_MAX_INPUT_CHARS", "2000"))
    )
    ai_request_timeout_seconds: float = field(
        default_factory=lambda: float(os.getenv("AI_REQUEST_TIMEOUT_SECONDS", "15.0"))
    )
    ai_rate_limit_per_minute: int = field(
        default_factory=lambda: int(os.getenv("AI_RATE_LIMIT_PER_MINUTE", "30"))
    )
    ai_daily_spend_cap_usd: float = field(
        default_factory=lambda: float(os.getenv("AI_DAILY_SPEND_CAP_USD", "5.0"))
    )


def _resolve_sqlite_path(raw_path: str) -> Path:
    """Resolve SQLite path relative to backend directory unless absolute."""
    path = Path(raw_path)
    if path.is_absolute():
        return path
    return BACKEND_DIR / path


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings."""
    _load_dotenv_if_present()
    return Settings()

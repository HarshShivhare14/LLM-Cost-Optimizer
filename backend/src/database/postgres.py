"""PostgreSQL / Supabase integration preparation for persistent reports and leads."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

from backend.src.core.config import get_settings


@dataclass(frozen=True)
class PostgresStatus:
    """Configuration status for PostgreSQL / Supabase persistence."""

    configured: bool
    provider: str
    message: str


class PersistentReportRepository(Protocol):
    """Repository interface for persistent shareable reports and leads (Phase 2+)."""

    def save_report(self, report_id: str, payload: dict) -> str:
        """Persist a calculation report and return its shareable ID."""
        ...

    def get_report(self, report_id: str) -> dict | None:
        """Fetch a persisted report by shareable ID."""
        ...

    def save_lead(self, lead_payload: dict) -> str:
        """Persist a captured lead record."""
        ...


def get_postgres_status() -> PostgresStatus:
    """Report whether PostgreSQL or Supabase credentials are configured."""
    settings = get_settings()
    if settings.supabase_url:
        return PostgresStatus(
            configured=True,
            provider="supabase",
            message="Supabase URL configured; repository persistence ready for Phase 2.",
        )
    if settings.database_url:
        return PostgresStatus(
            configured=True,
            provider="postgresql",
            message="PostgreSQL DATABASE_URL configured; repository persistence ready for Phase 2.",
        )
    return PostgresStatus(
        configured=False,
        provider="none",
        message="PostgreSQL/Supabase not configured; running with local SQLite only.",
    )

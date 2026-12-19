"""Persistent storage for shareable optimization reports and private leads."""

from __future__ import annotations

import contextlib
import json
import secrets
import sqlite3
import threading
from datetime import UTC, datetime
from pathlib import Path

import httpx

from backend.src.core.config import get_settings


class ReportStore:
    """Thread-safe store supporting SQLite locally and Supabase/PostgreSQL when configured.

    Strictly separates public report payloads from private lead records so public
    report retrieval never exposes email, company name, or role.
    """

    def __init__(self, db_path: str | Path | None = None) -> None:
        settings = get_settings()
        self.supabase_url = settings.supabase_url.rstrip("/")
        self.supabase_key = settings.supabase_service_role_key
        self._lock = threading.RLock()

        resolved = db_path if db_path is not None else settings.sqlite_db_path
        if str(resolved) != ":memory:":
            Path(resolved).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(str(resolved), check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_sqlite_tables()

    def _init_sqlite_tables(self) -> None:
        with self._lock:
            self._conn.execute("""
                CREATE TABLE IF NOT EXISTS optimization_reports (
                    id TEXT PRIMARY KEY,
                    created_at TEXT NOT NULL,
                    optimization_payload TEXT NOT NULL
                )
            """)
            self._conn.execute("""
                CREATE TABLE IF NOT EXISTS captured_leads (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    report_id TEXT,
                    email TEXT NOT NULL,
                    company_name TEXT,
                    role TEXT,
                    monthly_spend_band TEXT,
                    lead_type TEXT NOT NULL DEFAULT 'report_capture',
                    created_at TEXT NOT NULL
                )
            """)
            self._conn.commit()

    def _supabase_enabled(self) -> bool:
        return bool(self.supabase_url and self.supabase_key)

    def _supabase_headers(self) -> dict[str, str]:
        return {
            "apikey": self.supabase_key,
            "Authorization": f"Bearer {self.supabase_key}",
            "Content-Type": "application/json",
            "Prefer": "return=minimal",
        }

    def save_report(self, optimization_payload: dict) -> tuple[str, str]:
        """Persist a public optimization report and return (report_id, created_at)."""
        report_id = secrets.token_urlsafe(6).replace("-", "").replace("_", "")[:8].lower()
        created_at = datetime.now(UTC).isoformat()

        if self._supabase_enabled():
            with contextlib.suppress(httpx.HTTPError):
                httpx.post(
                    f"{self.supabase_url}/rest/v1/optimization_reports",
                    headers=self._supabase_headers(),
                    json={
                        "id": report_id,
                        "created_at": created_at,
                        "current_monthly_spend": optimization_payload["current_monthly_spend"],
                        "optimized_monthly_spend": optimization_payload["optimized_monthly_spend"],
                        "monthly_savings": optimization_payload["monthly_savings"],
                        "annual_savings": optimization_payload["annual_savings"],
                        "savings_pct": optimization_payload["savings_pct"],
                        "workload_count": len(optimization_payload.get("workloads", [])),
                        "optimization_payload": optimization_payload,
                    },
                    timeout=5.0,
                ).raise_for_status()

        with self._lock:
            self._conn.execute(
                "INSERT INTO optimization_reports (id, created_at, optimization_payload) VALUES (?, ?, ?)",
                (report_id, created_at, json.dumps(optimization_payload)),
            )
            self._conn.commit()

        return report_id, created_at

    def get_public_report(self, report_id: str) -> dict | None:
        """Fetch ONLY public report fields; never returns lead/PII columns."""
        with self._lock:
            row = self._conn.execute(
                "SELECT id, created_at, optimization_payload FROM optimization_reports WHERE id = ?",
                (report_id,),
            ).fetchone()
        if row is not None:
            return {
                "report_id": row["id"],
                "created_at": row["created_at"],
                "optimization": json.loads(row["optimization_payload"]),
            }

        if self._supabase_enabled():
            try:
                res = httpx.get(
                    f"{self.supabase_url}/rest/v1/optimization_reports",
                    headers=self._supabase_headers(),
                    params={
                        "id": f"eq.{report_id}",
                        "select": "id,created_at,optimization_payload",
                    },
                    timeout=5.0,
                )
                res.raise_for_status()
                items = res.json()
                if items:
                    return {
                        "report_id": items[0]["id"],
                        "created_at": items[0]["created_at"],
                        "optimization": items[0]["optimization_payload"],
                    }
            except httpx.HTTPError:
                return None
        return None

    def save_lead(
        self,
        email: str,
        report_id: str | None = None,
        company_name: str | None = None,
        role: str | None = None,
        monthly_spend_band: str | None = None,
        lead_type: str = "report_capture",
    ) -> int:
        """Persist private lead information separately from public reports."""
        created_at = datetime.now(UTC).isoformat()

        if self._supabase_enabled():
            with contextlib.suppress(httpx.HTTPError):
                httpx.post(
                    f"{self.supabase_url}/rest/v1/captured_leads",
                    headers=self._supabase_headers(),
                    json={
                        "report_id": report_id,
                        "email": email,
                        "company_name": company_name,
                        "role": role,
                        "monthly_spend_band": monthly_spend_band,
                        "lead_type": lead_type,
                        "created_at": created_at,
                    },
                    timeout=5.0,
                ).raise_for_status()

        with self._lock:
            cursor = self._conn.execute(
                """
                INSERT INTO captured_leads
                    (report_id, email, company_name, role, monthly_spend_band, lead_type, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (report_id, email, company_name, role, monthly_spend_band, lead_type, created_at),
            )
            self._conn.commit()
            return int(cursor.lastrowid or 0)

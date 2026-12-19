"""Tests for shareable reports, lead privacy, and honest transactional email states (Prompt 4)."""

from __future__ import annotations

import sys
from pathlib import Path

from fastapi.testclient import TestClient

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from backend.src.api import reports as reports_api  # noqa: E402
from backend.src.database.report_store import ReportStore  # noqa: E402
from backend.src.main import app  # noqa: E402
from backend.src.services.email_service import EmailResult  # noqa: E402

client = TestClient(app)


def _sample_optimization_payload() -> dict:
    res = client.post(
        "/api/optimize",
        json=[
            {
                "workload_name": "Support Chat",
                "provider": "openai",
                "model_id": "gpt-4o",
                "monthly_requests": 40000,
                "avg_input_tokens": 800,
                "avg_output_tokens": 250,
                "task_type": "chat",
                "quality_requirement": "good_enough",
                "repeated_prefix_pct": 60.0,
                "batch_eligible_pct": 0.0,
            }
        ],
    )
    assert res.status_code == 200
    return res.json()


def test_save_report_hides_private_lead_info_on_public_endpoint(tmp_path) -> None:
    store = ReportStore(db_path=tmp_path / "test_reports.db")
    app.dependency_overrides[reports_api.get_report_store] = lambda: store
    try:
        opt = _sample_optimization_payload()
        save_res = client.post(
            "/api/reports",
            json={
                "optimization": opt,
                "email": "private-founder@acme.com",
                "company_name": "Acme Secret Corp",
                "role": "CTO",
                "monthly_spend_band": "10k_50k",
            },
        )
        assert save_res.status_code == 200
        saved = save_res.json()
        assert saved["lead_saved"] is True
        assert saved["share_path"] == f"/report/{saved['report_id']}"
        # Without RESEND_API_KEY configured, must honestly report email_sent=False
        assert saved["email_sent"] is False
        assert saved["email_status"] == "not_configured"

        public_res = client.get(f"/api/reports/{saved['report_id']}")
        assert public_res.status_code == 200
        public_text = public_res.text
        assert "private-founder@acme.com" not in public_text
        assert "Acme Secret Corp" not in public_text
        assert "CTO" not in public_text
        public_json = public_res.json()
        assert public_json["report_id"] == saved["report_id"]
        assert public_json["optimization"]["monthly_savings"] == opt["monthly_savings"]
    finally:
        app.dependency_overrides.clear()


def test_email_failure_and_success_states_are_honest(tmp_path, monkeypatch) -> None:
    store = ReportStore(db_path=tmp_path / "test_email.db")
    app.dependency_overrides[reports_api.get_report_store] = lambda: store
    try:
        opt = _sample_optimization_payload()

        monkeypatch.setattr(
            reports_api,
            "send_report_email",
            lambda **_kwargs: EmailResult(
                sent=False,
                status="failed",
                error="Email provider returned HTTP 502.",
            ),
        )
        fail_res = client.post(
            "/api/reports",
            json={"optimization": opt, "email": "user@example.com"},
        )
        assert fail_res.status_code == 200
        assert fail_res.json()["email_sent"] is False
        assert fail_res.json()["email_status"] == "failed"

        monkeypatch.setattr(
            reports_api,
            "send_report_email",
            lambda **_kwargs: EmailResult(sent=True, status="sent", message_id="re_123"),
        )
        ok_res = client.post(
            "/api/reports",
            json={"optimization": opt, "email": "user@example.com"},
        )
        assert ok_res.status_code == 200
        assert ok_res.json()["email_sent"] is True
        assert ok_res.json()["email_status"] == "sent"
    finally:
        app.dependency_overrides.clear()


def test_public_report_not_found_returns_404(tmp_path) -> None:
    store = ReportStore(db_path=tmp_path / "test_404.db")
    app.dependency_overrides[reports_api.get_report_store] = lambda: store
    try:
        res = client.get("/api/reports/doesnotexist")
        assert res.status_code == 404
    finally:
        app.dependency_overrides.clear()


def test_price_drop_subscription(tmp_path) -> None:
    store = ReportStore(db_path=tmp_path / "test_sub.db")
    app.dependency_overrides[reports_api.get_report_store] = lambda: store
    try:
        res = client.post(
            "/api/leads/subscribe",
            json={"email": "alerts@company.com"},
        )
        assert res.status_code == 200
        assert res.json()["subscribed"] is True
    finally:
        app.dependency_overrides.clear()

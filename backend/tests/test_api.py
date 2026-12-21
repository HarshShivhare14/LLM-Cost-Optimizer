"""Tests for the FastAPI backend endpoints, 6-provider catalog, AI intake, and concurrency."""

from __future__ import annotations

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from fastapi.testclient import TestClient

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from backend.src.database.sqlite_manager import SQLiteManager  # noqa: E402
from backend.src.main import app  # noqa: E402
from backend.src.models.core_models import UsageRecord  # noqa: E402

client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["sqlite_ok"] is True
    assert data["models_loaded"] >= 16


def test_six_provider_catalog_and_filters() -> None:
    response = client.get("/api/models")
    assert response.status_code == 200
    data = response.json()
    assert set(data["providers"]) == {
        "anthropic",
        "deepseek",
        "google",
        "groq",
        "mistral",
        "openai",
    }
    assert data["count"] >= 16

    economy = client.get("/api/models?tier=economy").json()
    assert economy["count"] >= 6
    assert all(m["quality_tier"] == "economy" for m in economy["models"])

    search_res = client.get("/api/models?search=claude").json()
    assert search_res["count"] == 3
    assert all(m["provider"] == "anthropic" for m in search_res["models"])


def test_pricing_validation_endpoint() -> None:
    response = client.get("/api/pricing")
    assert response.status_code == 200
    data = response.json()
    assert data["currency"] == "USD"
    assert data["count"] >= 16
    for item in data["pricing"]:
        assert item["input_price_per_1m"] >= 0
        assert item["output_price_per_1m"] >= 0
        assert item["context_window"] > 0
        assert item["pricing_url"].startswith("https://")
        assert item["last_verified"] == "2026-12-19"
        assert set(item["task_tiers"].keys()) == {
            "chat",
            "classification",
            "summarization",
            "code_generation",
            "rag_qa",
            "agentic",
        }


def test_router_classify_simple_and_complex() -> None:
    simple = client.post("/api/router/classify", json={"content": "Hello world"})
    assert simple.status_code == 200
    assert simple.json()["complexity"] == "simple"
    assert simple.json()["quality_tier"] == "economy"

    complex_req = client.post(
        "/api/router/classify",
        json={
            "content": (
                "Analyze and compare the trade-offs between microservices and "
                "monolithic architecture step by step:\n1. Latency\n2. Cost\n3. Scaling"
            )
        },
    )
    assert complex_req.status_code == 200
    assert complex_req.json()["complexity"] == "complex"


def test_router_classify_validation_and_budget_error() -> None:
    empty = client.post("/api/router/classify", json={"content": ""})
    assert empty.status_code == 422

    impossible = client.post(
        "/api/router/classify",
        json={"content": "Hello world", "max_cost": 0.0000001},
    )
    assert impossible.status_code == 400
    assert impossible.json()["error_type"] == "ValueError"


def test_workload_creation_multiple_lines_and_invalid_input() -> None:
    lines = [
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
        },
        {
            "workload_name": "Nightly Ticket Summary",
            "provider": "openai",
            "model_id": "gpt-4o-mini",
            "monthly_requests": 200000,
            "avg_input_tokens": 1200,
            "avg_output_tokens": 150,
            "task_type": "summarization",
            "quality_requirement": "cheapest_that_works",
            "repeated_prefix_pct": 20.0,
            "batch_eligible_pct": 100.0,
        },
    ]
    res = client.post("/api/workloads/validate-lines", json=lines)
    assert res.status_code == 200
    assert res.json()["valid"] is True
    assert res.json()["count"] == 2
    assert res.json()["total_monthly_requests"] == 240000

    bad_pct = client.post(
        "/api/workloads/validate-lines",
        json=[{**lines[0], "repeated_prefix_pct": 150.0}],
    )
    assert bad_pct.status_code == 422

    empty_list = client.post("/api/workloads/validate-lines", json=[])
    assert empty_list.status_code == 400


def test_calculate_and_recommendations_endpoints() -> None:
    payload = {
        "workload": {
            "workload_name": "doc-qa",
            "daily_requests": 1000,
            "avg_input_tokens": 1000,
            "avg_output_tokens": 500,
            "cache_hit_rate": 0.5,
            "batch_percentage": 0.0,
        }
    }
    response = client.post("/api/calculate", json=payload)
    assert response.status_code == 200
    assert response.json()["cheapest_model_id"] == "gemini-2.0-flash-lite"

    rec = client.post("/api/recommendations", json=payload)
    assert rec.status_code == 200
    assert len(rec.json()["recommendations"]) >= 1


def test_ai_intake_endpoint_works_without_api_key(monkeypatch) -> None:
    from ai.src.providers.safety_guard import AISafetyGuard

    monkeypatch.setattr(AISafetyGuard, "get_server_api_key", staticmethod(lambda _provider: None))
    status_res = client.get("/api/intake/status")
    assert status_res.status_code == 200
    assert status_res.json()["has_server_key"] is False

    res = client.post(
        "/api/intake/parse",
        json={"description": "40,000 support chats monthly on GPT-4"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "fallback_to_manual"
    assert "not configured" in (data["fallback_reason"] or "").lower()


def test_ai_intake_cors_preflight_and_end_to_end_parse_to_optimize(monkeypatch) -> None:
    preflight = client.options(
        "/api/intake/parse",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == "http://localhost:3000"

    monkeypatch.setenv("OPENAI_API_KEY", "test-key-not-real")
    from backend.src.api import intake as intake_api

    service = intake_api.get_ai_intake_service()
    monkeypatch.setattr(
        service.orchestrator,
        "_invoke_provider",
        lambda *_args, **_kwargs: """{
          "workloads": [
            {
              "workload_name": "Support Chat",
              "provider": "openai",
              "model_id": "gpt-4o",
              "monthly_requests": 40000,
              "avg_input_tokens": 800,
              "avg_output_tokens": 250,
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
        }""",
    )
    parse_res = client.post(
        "/api/intake/parse",
        json={"description": "40,000 support chats monthly on GPT-4 with long system prompts"},
    )
    assert parse_res.status_code == 200
    parsed = parse_res.json()
    assert parsed["status"] == "extracted"
    assert parsed["requires_user_confirmation"] is True
    assert parsed["workloads"][0]["field_provenance"]["monthly_requests"] == "user_provided"

    # Simulate user confirmation -> POST /api/optimize
    opt_res = client.post("/api/optimize", json=parsed["workloads"])
    assert opt_res.status_code == 200
    assert opt_res.json()["monthly_savings"] > 0


def test_sqlite_manager_concurrent_writes() -> None:
    manager = SQLiteManager(db_path=":memory:")

    def write_one(idx: int) -> int:
        record = UsageRecord(
            model="gemini-2.0-flash-lite",
            department="engineering",
            project_id=f"proj-{idx}",
            input_tokens=100,
            output_tokens=50,
            cost=0.00003,
            latency_ms=120.0,
        )
        return manager.execute_locked(manager.tracker.log_usage, record)

    with ThreadPoolExecutor(max_workers=4) as pool:
        ids = list(pool.map(write_one, range(12)))

    assert len(ids) == 12
    assert manager.execute_locked(manager.tracker.get_record_count) == 12
    manager.close()

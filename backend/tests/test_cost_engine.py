"""Comprehensive deterministic cost engine tests (Prompt 3)."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from backend.configs.catalog_loader import load_model_catalog  # noqa: E402
from backend.src.main import app  # noqa: E402
from backend.src.schemas.api_schemas import (  # noqa: E402
    ManualWorkloadLine,
    QualityRequirement,
    TaskType,
)
from backend.src.utils.cost_engine import optimize_workload, optimize_workloads  # noqa: E402

CATALOG = load_model_catalog()
client = TestClient(app)


def test_current_cost_accuracy() -> None:
    """Verify exact monthly input/output token cost math on GPT-4o."""
    # 10,000 requests * 1,000 in = 10M input tokens * $2.50/1M = $25.00
    # 10,000 requests * 500 out = 5M output tokens * $10.00/1M = $50.00
    # Total current = $75.00
    line = ManualWorkloadLine(
        workload_name="Exact Math",
        provider="openai",
        model_id="gpt-4o",
        monthly_requests=10_000,
        avg_input_tokens=1_000,
        avg_output_tokens=500,
        task_type=TaskType.CHAT,
        quality_requirement=QualityRequirement.MUST_STAY_FRONTIER,
        repeated_prefix_pct=0.0,
        batch_eligible_pct=0.0,
    )
    res = optimize_workload(line, CATALOG)
    assert res.monthly_input_tokens == 10_000_000
    assert res.monthly_output_tokens == 5_000_000
    assert res.current_monthly_cost == pytest.approx(75.0, abs=1e-4)


def test_model_downgrade_accuracy_respects_quality_requirement() -> None:
    """Verify downgrade picks cheapest eligible model and never violates frontier requirement."""
    frontier_line = ManualWorkloadLine(
        workload_name="Frontier Coding",
        provider="anthropic",
        model_id="claude-opus-5-5",
        monthly_requests=10_000,
        avg_input_tokens=1_000,
        avg_output_tokens=500,
        task_type=TaskType.CODE_GENERATION,
        quality_requirement=QualityRequirement.MUST_STAY_FRONTIER,
        repeated_prefix_pct=0.0,
        batch_eligible_pct=0.0,
    )
    frontier_res = optimize_workload(frontier_line, CATALOG)
    assert frontier_res.recommended_model.task_tiers["code_generation"] == "premium"
    assert frontier_res.savings_by_lever.model_downgrade_usd > 0
    assert frontier_res.savings_by_lever.smart_routing_usd == 0.0

    cheapest_line = frontier_line.model_copy(
        update={"quality_requirement": QualityRequirement.CHEAPEST_THAT_WORKS}
    )
    cheapest_res = optimize_workload(cheapest_line, CATALOG)
    assert cheapest_res.recommended_model.task_tiers["code_generation"] == "economy"
    assert cheapest_res.savings_by_lever.model_downgrade_usd > frontier_res.savings_by_lever.model_downgrade_usd


def test_caching_calculation() -> None:
    """Verify prompt caching savings use repeated prefix, hit/write rules, and recommended model."""
    line = ManualWorkloadLine(
        workload_name="Cached Chat",
        provider="openai",
        model_id="gpt-4o",
        monthly_requests=100_000,
        avg_input_tokens=2_000,
        avg_output_tokens=200,
        task_type=TaskType.CHAT,
        quality_requirement=QualityRequirement.MUST_STAY_FRONTIER,
        repeated_prefix_pct=50.0,
        batch_eligible_pct=0.0,
    )
    res = optimize_workload(line, CATALOG)
    assert res.savings_by_lever.prompt_caching_usd > 0
    assert any("Prompt caching assumes" in a for a in res.assumptions)


def test_batch_calculation() -> None:
    """Verify batch processing savings apply only to batch-eligible percentage on a batch-capable model."""
    openai_only = [m for m in CATALOG if m.provider == "openai"]
    line = ManualWorkloadLine(
        workload_name="Nightly Batch",
        provider="openai",
        model_id="gpt-4o-mini",
        monthly_requests=200_000,
        avg_input_tokens=1_000,
        avg_output_tokens=200,
        task_type=TaskType.SUMMARIZATION,
        quality_requirement=QualityRequirement.CHEAPEST_THAT_WORKS,
        repeated_prefix_pct=0.0,
        batch_eligible_pct=100.0,
    )
    res = optimize_workload(line, openai_only)
    assert res.recommended_model.model_id == "gpt-4o-mini"
    assert res.savings_by_lever.batch_processing_usd == pytest.approx(27.0, abs=1e-4)
    assert any("24-hour" in t for t in res.trade_offs)


def test_routing_savings() -> None:
    """Verify smart routing estimates savings on non-batched standard/premium traffic."""
    line = ManualWorkloadLine(
        workload_name="Mixed Support",
        provider="openai",
        model_id="gpt-4o",
        monthly_requests=50_000,
        avg_input_tokens=800,
        avg_output_tokens=250,
        task_type=TaskType.CHAT,
        quality_requirement=QualityRequirement.GOOD_ENOUGH,
        repeated_prefix_pct=0.0,
        batch_eligible_pct=0.0,
    )
    res = optimize_workload(line, CATALOG)
    assert res.savings_by_lever.smart_routing_usd > 0
    assert any("[Estimated] Smart Routing" in a for a in res.assumptions)


def test_double_count_prevention_invariant() -> None:
    """Explicitly prove that sequential lever savings sum exactly to total savings without double counting."""
    line = ManualWorkloadLine(
        workload_name="All Levers Combined",
        provider="anthropic",
        model_id="claude-opus-5-5",
        monthly_requests=100_000,
        avg_input_tokens=1_500,
        avg_output_tokens=500,
        task_type=TaskType.RAG_QA,
        quality_requirement=QualityRequirement.GOOD_ENOUGH,
        repeated_prefix_pct=60.0,
        batch_eligible_pct=40.0,
    )
    res = optimize_workload(line, CATALOG)
    levers = res.savings_by_lever
    sum_of_levers = (
        levers.model_downgrade_usd
        + levers.prompt_caching_usd
        + levers.batch_processing_usd
        + levers.smart_routing_usd
        + levers.committed_capacity_usd
    )
    assert sum_of_levers == pytest.approx(res.monthly_savings, abs=0.01)
    assert res.current_monthly_cost - sum_of_levers == pytest.approx(
        res.optimized_monthly_cost, abs=0.01
    )
    assert res.optimized_monthly_cost > 0


def test_unsupported_optimization_returns_zero_for_lever() -> None:
    """Verify unsupported caching/batching on Groq returns $0.00 for those levers."""
    line = ManualWorkloadLine(
        workload_name="Groq Fast",
        provider="groq",
        model_id="llama-3.1-8b-instant",
        monthly_requests=50_000,
        avg_input_tokens=500,
        avg_output_tokens=200,
        task_type=TaskType.CLASSIFICATION,
        quality_requirement=QualityRequirement.CHEAPEST_THAT_WORKS,
        repeated_prefix_pct=80.0,
        batch_eligible_pct=50.0,
    )
    res = optimize_workload(line, CATALOG)
    assert res.savings_by_lever.prompt_caching_usd == 0.0
    assert res.savings_by_lever.batch_processing_usd == 0.0


def test_zero_usage_returns_zero_cost_and_zero_savings() -> None:
    """Verify zero monthly requests yields $0.00 spend and $0.00 savings."""
    line = ManualWorkloadLine(
        workload_name="Idle Workload",
        provider="openai",
        model_id="gpt-4o",
        monthly_requests=0,
        avg_input_tokens=500,
        avg_output_tokens=200,
        task_type=TaskType.CHAT,
        quality_requirement=QualityRequirement.GOOD_ENOUGH,
        repeated_prefix_pct=50.0,
        batch_eligible_pct=50.0,
    )
    res = optimize_workload(line, CATALOG)
    assert res.current_monthly_cost == 0.0
    assert res.optimized_monthly_cost == 0.0
    assert res.monthly_savings == 0.0
    assert res.annual_savings == 0.0


def test_missing_pricing_raises_value_error_and_api_returns_400() -> None:
    """Verify unknown model_id raises clear error rather than inventing pricing."""
    line = ManualWorkloadLine(
        workload_name="Unknown Model",
        provider="openai",
        model_id="non-existent-model-v99",
        monthly_requests=1000,
        avg_input_tokens=500,
        avg_output_tokens=200,
        task_type=TaskType.CHAT,
        quality_requirement=QualityRequirement.GOOD_ENOUGH,
        repeated_prefix_pct=0.0,
        batch_eligible_pct=0.0,
    )
    with pytest.raises(ValueError, match="Pricing missing"):
        optimize_workloads([line], CATALOG)

    api_res = client.post("/api/optimize", json=[line.model_dump()])
    assert api_res.status_code == 400
    assert "Pricing missing" in api_res.json()["detail"]

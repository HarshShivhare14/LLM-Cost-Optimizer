"""Deterministic workload cost calculation helpers."""

from __future__ import annotations

from backend.src.models.domain import ModelConfig

DAYS_PER_MONTH = 30
MONTHS_PER_YEAR = 12


def calculate_model_workload_cost(
    model: ModelConfig,
    daily_requests: int,
    avg_input_tokens: int,
    avg_output_tokens: int,
    cache_hit_rate: float = 0.0,
    cached_input_discount: float = 0.5,
    batch_percentage: float = 0.0,
    batch_discount: float = 0.5,
) -> dict[str, float]:
    """Compute deterministic per-request, daily, monthly, and annual costs for a model.

    Uses exact per-1K token rates from ModelConfig, applying optional prompt caching
    discount on cached input tokens and batch API discount on batched requests.
    """
    effective_input_factor = (1.0 - cache_hit_rate) + (cache_hit_rate * (1.0 - cached_input_discount))
    effective_batch_factor = (1.0 - batch_percentage) + (batch_percentage * (1.0 - batch_discount))

    base_input_cost = (avg_input_tokens / 1000.0) * model.cost_per_1k_input
    base_output_cost = (avg_output_tokens / 1000.0) * model.cost_per_1k_output

    adjusted_input_cost = base_input_cost * effective_input_factor * effective_batch_factor
    adjusted_output_cost = base_output_cost * effective_batch_factor
    cost_per_request = adjusted_input_cost + adjusted_output_cost

    daily_cost = cost_per_request * daily_requests
    monthly_cost = daily_cost * DAYS_PER_MONTH
    annual_cost = monthly_cost * MONTHS_PER_YEAR

    unoptimized_cost_per_request = base_input_cost + base_output_cost
    monthly_savings_from_optimizations = (
        (unoptimized_cost_per_request - cost_per_request) * daily_requests * DAYS_PER_MONTH
    )

    return {
        "cost_per_request": round(cost_per_request, 6),
        "daily_cost": round(daily_cost, 4),
        "monthly_cost": round(monthly_cost, 2),
        "annual_cost": round(annual_cost, 2),
        "monthly_optimization_savings": round(max(0.0, monthly_savings_from_optimizations), 2),
    }

"""Workload validation, deterministic calculation, and recommendation endpoints."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from backend.src.api.deps import get_optimizer_service
from backend.src.schemas.api_schemas import (
    CalculateRequest,
    CalculateResponse,
    ManualWorkloadLine,
    OptimizationResponse,
    RecommendationRequest,
    RecommendationResponse,
    WorkloadInput,
    WorkloadValidationResponse,
)
from backend.src.services.optimizer_service import OptimizerService

router = APIRouter(tags=["Workloads & Cost Engine"])


@router.post(
    "/workloads/validate",
    response_model=WorkloadValidationResponse,
    summary="Validate structured AI workload parameters",
)
def validate_workload(
    payload: WorkloadInput,
    service: Annotated[OptimizerService, Depends(get_optimizer_service)],
) -> WorkloadValidationResponse:
    """Validate workload inputs and return normalized monthly token projections."""
    return service.validate_workload(payload)


@router.post(
    "/workloads/validate-lines",
    summary="Validate one or more 9-field manual workload lines",
)
def validate_workload_lines(
    lines: list[ManualWorkloadLine],
) -> dict:
    """Validate 9-field manual workload lines (provider, model, requests, tokens, task, quality, caching, batching)."""
    if not lines:
        raise ValueError("At least one workload line is required.")
    return {
        "valid": True,
        "count": len(lines),
        "total_monthly_requests": sum(line.monthly_requests for line in lines),
        "workloads": [line.model_dump() for line in lines],
    }


@router.post(
    "/calculate",
    response_model=CalculateResponse,
    summary="Calculate deterministic costs across LLM models",
)
def calculate_costs(
    payload: CalculateRequest,
    service: Annotated[OptimizerService, Depends(get_optimizer_service)],
) -> CalculateResponse:
    """Compute per-request, daily, monthly, and annual costs across models."""
    return service.calculate_costs(payload)


@router.post(
    "/optimize",
    response_model=OptimizationResponse,
    summary="Run deterministic 5-step cost optimization across workloads",
)
def optimize_workload_lines(
    lines: list[ManualWorkloadLine],
    service: Annotated[OptimizerService, Depends(get_optimizer_service)],
) -> OptimizationResponse:
    """Calculate current spend, optimized spend, and per-lever savings without double counting."""
    return service.optimize(lines)


@router.get(
    "/analytics/historical",
    summary="Get actual historical usage analytics (separate from projected savings)",
)
def historical_analytics(
    service: Annotated[OptimizerService, Depends(get_optimizer_service)],
) -> dict:
    """Return actual SQLite spend metrics from TokenAnalytics."""
    return service.get_historical_analytics()


@router.post(
    "/recommendations",
    response_model=RecommendationResponse,
    summary="Generate optimal model and cost optimization recommendations",
)
def get_recommendations(
    payload: RecommendationRequest,
    service: Annotated[OptimizerService, Depends(get_optimizer_service)],
) -> RecommendationResponse:
    """Recommend optimal model routing, caching, and batching levers."""
    return service.recommend(payload)

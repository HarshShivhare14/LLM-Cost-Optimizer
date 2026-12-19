"""Health check endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from backend.src.api.deps import get_optimizer_service
from backend.src.schemas.api_schemas import HealthResponse
from backend.src.services.optimizer_service import OptimizerService

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, summary="Service health check")
def health_check(
    service: Annotated[OptimizerService, Depends(get_optimizer_service)],
) -> HealthResponse:
    """Verify API readiness, SQLite connectivity, and loaded model count."""
    return service.get_health()

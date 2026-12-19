"""Smart routing classification endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from backend.src.api.deps import get_optimizer_service
from backend.src.schemas.api_schemas import RouterClassifyRequest, RouterClassifyResponse
from backend.src.services.optimizer_service import OptimizerService

router = APIRouter(prefix="/router", tags=["Smart Router"])


@router.post(
    "/classify",
    response_model=RouterClassifyResponse,
    summary="Classify prompt complexity and select optimal model",
)
def classify_and_route(
    payload: RouterClassifyRequest,
    service: Annotated[OptimizerService, Depends(get_optimizer_service)],
) -> RouterClassifyResponse:
    """Run SmartRouter complexity classification and model selection."""
    return service.classify_and_route(payload)

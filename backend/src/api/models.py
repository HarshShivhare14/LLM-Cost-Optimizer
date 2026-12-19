"""Model catalog and pricing endpoints."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from backend.src.api.deps import get_optimizer_service
from backend.src.models.domain import QualityTier
from backend.src.schemas.api_schemas import ModelsResponse, PricingResponse
from backend.src.services.optimizer_service import OptimizerService

router = APIRouter(tags=["Models & Pricing"])


@router.get("/models", response_model=ModelsResponse, summary="List 6-provider LLM catalog")
def list_models(
    service: Annotated[OptimizerService, Depends(get_optimizer_service)],
    tier: Annotated[QualityTier | None, Query(description="Filter by quality tier")] = None,
    provider: Annotated[str | None, Query(description="Filter by provider name")] = None,
    search: Annotated[str | None, Query(description="Search by model ID or display name")] = None,
) -> ModelsResponse:
    """Return verified models across 6 providers from model_catalog.yaml."""
    models = service.list_catalog_models(tier=tier, provider=provider, search=search)
    providers = sorted({m.provider for m in models})
    return ModelsResponse(count=len(models), providers=providers, models=models)


@router.get("/pricing", response_model=PricingResponse, summary="Get 6-provider model pricing")
def get_pricing(
    service: Annotated[OptimizerService, Depends(get_optimizer_service)],
) -> PricingResponse:
    """Return verified per-1M token pricing, cache rates, batch rates, and source URLs."""
    pricing = service.get_catalog_pricing()
    return PricingResponse(count=len(pricing), pricing=pricing)

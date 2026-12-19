"""6-provider verified model catalog loader."""

from __future__ import annotations

from pathlib import Path

import yaml
from pydantic import BaseModel, Field

from backend.src.core.config import get_settings
from backend.src.models.domain import QualityTier


class CatalogModel(BaseModel):
    """Verified model catalog entry with cache, batch, and per-task tier metadata."""

    provider: str
    model_id: str
    display_name: str
    tier_role: str
    quality_tier: QualityTier
    input_price_per_1m: float = Field(ge=0)
    output_price_per_1m: float = Field(ge=0)
    cached_input_price_per_1m: float | None = Field(default=None, ge=0)
    batch_input_price_per_1m: float | None = Field(default=None, ge=0)
    batch_output_price_per_1m: float | None = Field(default=None, ge=0)
    context_window: int = Field(gt=0)
    pricing_url: str
    last_verified: str
    task_tiers: dict[str, QualityTier]


def load_model_catalog(catalog_path: Path | None = None) -> list[CatalogModel]:
    """Load and validate the 6-provider model catalog from YAML."""
    path = catalog_path or get_settings().model_catalog_path
    with open(path, encoding="utf-8") as f:
        raw = yaml.safe_load(f)
    return [CatalogModel(**item) for item in raw.get("models", [])]

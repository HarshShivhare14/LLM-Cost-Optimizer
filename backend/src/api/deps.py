"""FastAPI dependency providers."""

from __future__ import annotations

from functools import lru_cache

from backend.src.services.optimizer_service import OptimizerService


@lru_cache(maxsize=1)
def get_optimizer_service() -> OptimizerService:
    """Return a singleton OptimizerService instance."""
    return OptimizerService()

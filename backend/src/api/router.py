"""Root API router aggregating all /api endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from backend.src.api import health, intake, models, reports, routing, workloads

api_router = APIRouter(prefix="/api")
api_router.include_router(health.router)
api_router.include_router(models.router)
api_router.include_router(routing.router)
api_router.include_router(workloads.router)
api_router.include_router(intake.router)
api_router.include_router(reports.router)

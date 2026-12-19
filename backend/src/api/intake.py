"""Plain-English AI workload intake endpoints bridging to the independent ai/ module."""

from __future__ import annotations

from functools import lru_cache
from typing import Annotated

from fastapi import APIRouter, Depends, Request

from ai.schemas.intake_schemas import AIIntakeResponse, AIIntakeStatusResponse
from ai.src.intake.intake_service import AIIntakeService
from backend.src.schemas.api_schemas import AIIntakeRequest

router = APIRouter(prefix="/intake", tags=["AI Workload Intake"])


@lru_cache(maxsize=1)
def get_ai_intake_service() -> AIIntakeService:
    """Return a singleton AIIntakeService from the ai/ module."""
    return AIIntakeService()


@router.get(
    "/status",
    response_model=AIIntakeStatusResponse,
    summary="Check AI intake availability and remaining daily budget",
)
def intake_status(
    service: Annotated[AIIntakeService, Depends(get_ai_intake_service)],
) -> AIIntakeStatusResponse:
    """Return AI intake availability without exposing server API keys."""
    return service.get_status()


@router.post(
    "/parse",
    response_model=AIIntakeResponse,
    summary="Parse plain-English workload description into structured workload fields",
)
def parse_workload_description(
    payload: AIIntakeRequest,
    request: Request,
    service: Annotated[AIIntakeService, Depends(get_ai_intake_service)],
) -> AIIntakeResponse:
    """Extract structured workload fields via ai/ with manual fallback."""
    client_ip = request.client.host if request.client else "127.0.0.1"
    return service.parse_description(payload.description, client_ip=client_ip)

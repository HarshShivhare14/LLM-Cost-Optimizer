"""Public shareable report and private lead capture endpoints."""

from __future__ import annotations

from functools import lru_cache
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from backend.src.core.config import get_settings
from backend.src.database.report_store import ReportStore
from backend.src.schemas.api_schemas import (
    PriceDropSubscribeRequest,
    PublicReportResponse,
    SaveReportRequest,
    SaveReportResponse,
)
from backend.src.services.email_service import send_report_email

router = APIRouter(tags=["Reports & Lead Capture"])


@lru_cache(maxsize=1)
def get_report_store() -> ReportStore:
    return ReportStore()


@router.post(
    "/reports",
    response_model=SaveReportResponse,
    summary="Save shareable optimization report and optional lead",
)
def save_report(
    payload: SaveReportRequest,
    store: Annotated[ReportStore, Depends(get_report_store)],
) -> SaveReportResponse:
    """Persist report snapshot, store optional lead privately, and send report email if requested."""
    settings = get_settings()
    report_id, created_at = store.save_report(payload.optimization.model_dump())

    share_path = f"/report/{report_id}"
    share_url = f"{settings.frontend_base_url}{share_path}"

    lead_saved = False
    email_sent = False
    email_status = "not_requested"
    email_error: str | None = None

    email_clean = (payload.email or "").strip()
    if email_clean:
        if "@" not in email_clean or "." not in email_clean.split("@")[-1]:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Please enter a valid email address.",
            )
        store.save_lead(
            email=email_clean,
            report_id=report_id,
            company_name=payload.company_name,
            role=payload.role,
            monthly_spend_band=payload.monthly_spend_band,
            lead_type="report_capture",
        )
        lead_saved = True

        email_result = send_report_email(
            to_email=email_clean,
            report_url=share_url,
            monthly_savings=payload.optimization.monthly_savings,
            annual_savings=payload.optimization.annual_savings,
        )
        email_sent = email_result.sent
        email_status = email_result.status
        email_error = email_result.error

    return SaveReportResponse(
        report_id=report_id,
        share_path=share_path,
        share_url=share_url,
        created_at=created_at,
        lead_saved=lead_saved,
        email_sent=email_sent,
        email_status=email_status,
        email_error=email_error,
    )


@router.get(
    "/reports/{report_id}",
    response_model=PublicReportResponse,
    summary="Retrieve public shareable report (no PII)",
)
def get_public_report(
    report_id: str,
    store: Annotated[ReportStore, Depends(get_report_store)],
) -> PublicReportResponse:
    """Return public report data; strictly hides email, company, and role."""
    record = store.get_public_report(report_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report '{report_id}' not found.",
        )
    return PublicReportResponse(**record)


@router.post(
    "/leads/subscribe",
    summary="Subscribe for LLM price-drop notifications",
)
def subscribe_price_drops(
    payload: PriceDropSubscribeRequest,
    store: Annotated[ReportStore, Depends(get_report_store)],
) -> dict:
    """Save a price-drop notification subscription."""
    email_clean = payload.email.strip()
    if "@" not in email_clean or "." not in email_clean.split("@")[-1]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please enter a valid email address.",
        )
    store.save_lead(
        email=email_clean,
        report_id=None,
        company_name=payload.company_name,
        monthly_spend_band=payload.monthly_spend_band,
        lead_type="price_drop_alert",
    )
    return {"subscribed": True, "message": "Subscribed to verified LLM price-drop alerts."}

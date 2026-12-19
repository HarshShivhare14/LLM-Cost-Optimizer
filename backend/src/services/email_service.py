"""Transactional email service using Resend with honest delivery reporting."""

from __future__ import annotations

import logging
from dataclasses import dataclass

import httpx

from backend.src.core.config import get_settings

logger = logging.getLogger("llm_cost_optimizer.email")


@dataclass(frozen=True)
class EmailResult:
    """Honest result of attempting to send a transactional email."""

    sent: bool
    status: str  # "sent" | "not_configured" | "failed"
    message_id: str | None = None
    error: str | None = None


def send_report_email(
    to_email: str,
    report_url: str,
    monthly_savings: float,
    annual_savings: float,
) -> EmailResult:
    """Send a report link via Resend. Never claims sent unless provider confirms 2xx."""
    settings = get_settings()
    api_key = settings.resend_api_key.strip()
    if not api_key:
        return EmailResult(
            sent=False,
            status="not_configured",
            error="Transactional email provider (RESEND_API_KEY) is not configured on the server.",
        )

    subject = f"Your LLM Cost Optimization Report (${monthly_savings:,.2f}/mo potential savings)"
    html_body = (
        f"<h2>Your LLM Cost Optimization Report is Ready</h2>"
        f"<p>Estimated monthly savings: <strong>${monthly_savings:,.2f}/mo</strong> "
        f"(${annual_savings:,.2f}/yr).</p>"
        f"<p><a href='{report_url}'>View &amp; Share Your Report</a></p>"
        f"<p style='color:#64748b;font-size:12px;'>Public report links never expose your email or company name.</p>"
    )

    try:
        response = httpx.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "from": settings.resend_from_email,
                "to": [to_email],
                "subject": subject,
                "html": html_body,
            },
            timeout=10.0,
        )
        if 200 <= response.status_code < 300:
            data = response.json()
            return EmailResult(
                sent=True,
                status="sent",
                message_id=data.get("id"),
            )
        logger.warning("Resend returned %d: %s", response.status_code, response.text)
        return EmailResult(
            sent=False,
            status="failed",
            error=f"Email provider returned HTTP {response.status_code}.",
        )
    except httpx.HTTPError as exc:
        logger.warning("Resend HTTP error: %s", exc)
        return EmailResult(
            sent=False,
            status="failed",
            error=f"Email delivery failed: {type(exc).__name__}",
        )

"""Strict JSON & Pydantic validation for AI workload extraction."""

from __future__ import annotations

import json
import logging

from pydantic import ValidationError

from ai.schemas.intake_schemas import (
    AIExtractedWorkload,
    AIIntakeLLMOutput,
    AIIntakeResponse,
    FieldProvenance,
)

logger = logging.getLogger("llm_cost_optimizer.ai.validation")

REQUIRED_WORKLOAD_FIELDS = (
    "provider",
    "model_id",
    "monthly_requests",
    "avg_input_tokens",
    "avg_output_tokens",
    "task_type",
    "quality_requirement",
    "repeated_prefix_pct",
    "batch_eligible_pct",
)


def build_fallback_response(reason: str, remaining_budget_usd: float) -> AIIntakeResponse:
    """Create a manual-entry fallback response."""
    return AIIntakeResponse(
        status="fallback_to_manual",
        requires_user_confirmation=True,
        workloads=[],
        missing_fields_by_workload=[],
        fallback_reason=reason,
        remaining_daily_budget_usd=remaining_budget_usd,
    )


def validate_raw_llm_json(raw_text: str, remaining_budget_usd: float) -> AIIntakeResponse:
    """Validate raw LLM JSON output and annotate missing/inferred/user-provided provenance."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        lines = [line for line in cleaned.splitlines() if not line.strip().startswith("```")]
        cleaned = "\n".join(lines).strip()

    try:
        parsed_json = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        logger.warning("AI returned invalid JSON: %s", exc)
        return build_fallback_response(
            "AI returned invalid JSON. Switched to manual workload entry.",
            remaining_budget_usd,
        )

    try:
        validated = AIIntakeLLMOutput.model_validate(parsed_json)
    except ValidationError as exc:
        logger.warning("AI JSON failed Pydantic schema validation: %s", exc)
        return build_fallback_response(
            "AI output did not match workload schema. Switched to manual workload entry.",
            remaining_budget_usd,
        )

    missing_by_workload: list[list[str]] = []
    normalized_workloads: list[AIExtractedWorkload] = []

    for item in validated.workloads:
        provenance = dict(item.field_provenance)
        missing: list[str] = []
        for field_name in REQUIRED_WORKLOAD_FIELDS:
            val = getattr(item, field_name)
            if val is None:
                provenance[field_name] = FieldProvenance.MISSING
                missing.append(field_name)
            elif field_name not in provenance:
                provenance[field_name] = FieldProvenance.INFERRED

        item.field_provenance = provenance
        normalized_workloads.append(item)
        missing_by_workload.append(missing)

    return AIIntakeResponse(
        status="extracted",
        requires_user_confirmation=True,
        workloads=normalized_workloads,
        missing_fields_by_workload=missing_by_workload,
        fallback_reason=None,
        remaining_daily_budget_usd=remaining_budget_usd,
    )

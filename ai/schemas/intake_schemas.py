"""Pydantic schemas for AI workload intake and provenance tracking."""

from __future__ import annotations

from enum import StrEnum

from pydantic import BaseModel, Field


class AITaskType(StrEnum):
    CHAT = "chat"
    CLASSIFICATION = "classification"
    SUMMARIZATION = "summarization"
    CODE_GENERATION = "code_generation"
    RAG_QA = "rag_qa"
    AGENTIC = "agentic"


class AIQualityRequirement(StrEnum):
    MUST_STAY_FRONTIER = "must_stay_frontier"
    GOOD_ENOUGH = "good_enough"
    CHEAPEST_THAT_WORKS = "cheapest_that_works"


class FieldProvenance(StrEnum):
    USER_PROVIDED = "user_provided"
    INFERRED = "inferred"
    MISSING = "missing"


class AIExtractedWorkload(BaseModel):
    """AI-extracted workload with explicit provenance and nullable missing fields."""

    workload_name: str | None = None
    provider: str | None = None
    model_id: str | None = None
    monthly_requests: int | None = Field(default=None, gt=0, le=1_000_000_000)
    avg_input_tokens: int | None = Field(default=None, gt=0, le=2_000_000)
    avg_output_tokens: int | None = Field(default=None, gt=0, le=2_000_000)
    task_type: AITaskType | None = None
    quality_requirement: AIQualityRequirement | None = None
    repeated_prefix_pct: float | None = Field(default=None, ge=0.0, le=100.0)
    batch_eligible_pct: float | None = Field(default=None, ge=0.0, le=100.0)
    field_provenance: dict[str, FieldProvenance] = Field(default_factory=dict)
    notes: str | None = None


class AIIntakeLLMOutput(BaseModel):
    """Strict root schema expected from the server-side LLM."""

    workloads: list[AIExtractedWorkload] = Field(min_length=1)


class AIIntakeResponse(BaseModel):
    """Structured response returned by the AI module to the backend."""

    status: str  # "extracted" | "fallback_to_manual"
    requires_user_confirmation: bool = True
    workloads: list[AIExtractedWorkload] = Field(default_factory=list)
    missing_fields_by_workload: list[list[str]] = Field(default_factory=list)
    fallback_reason: str | None = None
    remaining_daily_budget_usd: float


class AIIntakeStatusResponse(BaseModel):
    """Public AI intake status without exposing any API keys."""

    ai_enabled: bool
    provider: str
    has_server_key: bool
    daily_spend_cap_usd: float
    remaining_daily_budget_usd: float
    max_input_chars: int

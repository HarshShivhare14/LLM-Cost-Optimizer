"""Pydantic request and response schemas for the FastAPI endpoints."""

from __future__ import annotations

from enum import StrEnum

from pydantic import BaseModel, Field, model_validator

from backend.configs.catalog_loader import CatalogModel
from backend.src.models.domain import Complexity, ModelConfig, QualityTier


class TaskType(StrEnum):
    """Supported LLM workload task categories."""

    CHAT = "chat"
    CLASSIFICATION = "classification"
    SUMMARIZATION = "summarization"
    CODE_GENERATION = "code_generation"
    RAG_QA = "rag_qa"
    AGENTIC = "agentic"


class QualityRequirement(StrEnum):
    """User quality requirement options for workload entry."""

    MUST_STAY_FRONTIER = "must_stay_frontier"
    GOOD_ENOUGH = "good_enough"
    CHEAPEST_THAT_WORKS = "cheapest_that_works"


class FieldProvenance(StrEnum):
    """Provenance of an AI-extracted field."""

    USER_PROVIDED = "user_provided"
    INFERRED = "inferred"
    MISSING = "missing"


class HealthResponse(BaseModel):
    """Response for GET /api/health."""

    status: str
    app_name: str
    version: str
    environment: str
    sqlite_ok: bool
    postgres_configured: bool
    postgres_provider: str
    models_loaded: int


class ModelsResponse(BaseModel):
    """Response for GET /api/models."""

    count: int
    providers: list[str]
    models: list[CatalogModel]


class ModelPricingItem(BaseModel):
    """Normalized pricing entry for a single LLM model."""

    display_name: str
    provider: str
    model_id: str
    tier_role: str
    quality_tier: QualityTier
    input_price_per_1m: float
    output_price_per_1m: float
    cached_input_price_per_1m: float | None
    batch_input_price_per_1m: float | None
    batch_output_price_per_1m: float | None
    context_window: int
    pricing_url: str
    last_verified: str
    task_tiers: dict[str, QualityTier]


class PricingResponse(BaseModel):
    """Response for GET /api/pricing."""

    currency: str = "USD"
    count: int
    pricing: list[ModelPricingItem]


class RouterClassifyRequest(BaseModel):
    """Request for POST /api/router/classify."""

    content: str = Field(min_length=1, description="Prompt text to classify and route")
    complexity: Complexity | None = Field(default=None, description="Optional override")
    department: str | None = Field(default=None)
    project_id: str | None = Field(default=None)
    max_cost: float | None = Field(default=None, ge=0)
    required_quality: QualityTier | None = Field(default=None)


class RouterClassifyResponse(BaseModel):
    """Response for POST /api/router/classify."""

    complexity: Complexity
    quality_tier: QualityTier
    selected_model: ModelConfig
    estimated_cost: float
    reason: str


class WorkloadInput(BaseModel):
    """Structured AI workload specification."""

    workload_name: str = Field(default="default-workload", min_length=1, max_length=120)
    daily_requests: int = Field(gt=0, le=100_000_000, description="Requests per day")
    avg_input_tokens: int = Field(gt=0, le=2_000_000, description="Average input tokens/request")
    avg_output_tokens: int = Field(gt=0, le=2_000_000, description="Average output tokens/request")
    complexity: Complexity = Field(default=Complexity.MODERATE)
    cache_hit_rate: float = Field(default=0.0, ge=0.0, le=1.0)
    batch_percentage: float = Field(default=0.0, ge=0.0, le=1.0)
    monthly_budget_usd: float | None = Field(default=None, gt=0)
    sample_prompt: str | None = Field(default=None, max_length=5000)

    @model_validator(mode="after")
    def validate_token_totals(self) -> WorkloadInput:
        if self.avg_input_tokens + self.avg_output_tokens > 2_500_000:
            raise ValueError("Combined input and output tokens per request exceed 2,500,000.")
        return self


class WorkloadValidationResponse(BaseModel):
    """Response for POST /api/workloads/validate."""

    valid: bool
    normalized_workload: WorkloadInput
    monthly_requests: int
    monthly_input_tokens: int
    monthly_output_tokens: int
    warnings: list[str]


class CalculateRequest(BaseModel):
    """Request for POST /api/calculate."""

    workload: WorkloadInput
    model_ids: list[str] | None = Field(
        default=None, description="Optional subset of model_ids to evaluate"
    )
    baseline_model_id: str | None = Field(
        default=None, description="Optional baseline model_id for savings comparison"
    )


class ModelCostBreakdown(BaseModel):
    """Deterministic cost breakdown for one model on a given workload."""

    model_id: str
    name: str
    provider: str
    quality_tier: QualityTier
    fits_context_window: bool
    within_budget: bool | None
    cost_per_request: float
    daily_cost: float
    monthly_cost: float
    annual_cost: float
    monthly_optimization_savings: float
    savings_vs_baseline_monthly: float
    savings_vs_baseline_pct: float


class CalculateResponse(BaseModel):
    """Response for POST /api/calculate."""

    workload_name: str
    baseline_model_id: str
    baseline_monthly_cost: float
    cheapest_model_id: str
    cheapest_monthly_cost: float
    results: list[ModelCostBreakdown]


class RecommendationRequest(BaseModel):
    """Request for POST /api/recommendations."""

    workload: WorkloadInput
    required_quality: QualityTier | None = Field(default=None)


class RecommendationItem(BaseModel):
    """Actionable cost optimization recommendation."""

    category: str
    title: str
    description: str
    estimated_monthly_savings_usd: float


class RecommendationResponse(BaseModel):
    """Response for POST /api/recommendations."""

    recommended_model: ModelConfig
    routing_reason: str
    projected_monthly_cost: float
    baseline_monthly_cost: float
    potential_monthly_savings: float
    recommendations: list[RecommendationItem]


class ManualWorkloadLine(BaseModel):
    """Complete 9-field manual workload line specification (Part B)."""

    id: str | None = Field(default=None)
    workload_name: str = Field(default="Workload", min_length=1, max_length=120)
    provider: str = Field(min_length=1)
    model_id: str = Field(min_length=1)
    monthly_requests: int = Field(ge=0, le=1_000_000_000)
    avg_input_tokens: int = Field(gt=0, le=2_000_000)
    avg_output_tokens: int = Field(gt=0, le=2_000_000)
    task_type: TaskType
    quality_requirement: QualityRequirement
    repeated_prefix_pct: float = Field(default=0.0, ge=0.0, le=100.0)
    batch_eligible_pct: float = Field(default=0.0, ge=0.0, le=100.0)


class AIExtractedWorkload(BaseModel):
    """AI-extracted workload with explicit provenance and nullable missing fields."""

    workload_name: str | None = None
    provider: str | None = None
    model_id: str | None = None
    monthly_requests: int | None = Field(default=None, gt=0, le=1_000_000_000)
    avg_input_tokens: int | None = Field(default=None, gt=0, le=2_000_000)
    avg_output_tokens: int | None = Field(default=None, gt=0, le=2_000_000)
    task_type: TaskType | None = None
    quality_requirement: QualityRequirement | None = None
    repeated_prefix_pct: float | None = Field(default=None, ge=0.0, le=100.0)
    batch_eligible_pct: float | None = Field(default=None, ge=0.0, le=100.0)
    field_provenance: dict[str, FieldProvenance] = Field(default_factory=dict)
    notes: str | None = None


class AIIntakeLLMOutput(BaseModel):
    """Strict root schema expected from the server-side LLM."""

    workloads: list[AIExtractedWorkload] = Field(min_length=1)


class AIIntakeRequest(BaseModel):
    """Request for POST /api/intake/parse."""

    description: str = Field(min_length=1, max_length=5000)


class AIIntakeResponse(BaseModel):
    """Response for POST /api/intake/parse."""

    status: str  # "extracted" | "fallback_to_manual"
    requires_user_confirmation: bool = True
    workloads: list[AIExtractedWorkload] = Field(default_factory=list)
    missing_fields_by_workload: list[list[str]] = Field(default_factory=list)
    fallback_reason: str | None = None
    remaining_daily_budget_usd: float


class AIIntakeStatusResponse(BaseModel):
    """Response for GET /api/intake/status."""

    ai_enabled: bool
    provider: str
    has_server_key: bool
    daily_spend_cap_usd: float
    remaining_daily_budget_usd: float
    max_input_chars: int


class LeverBreakdown(BaseModel):
    """Sequential per-lever savings breakdown (prevents double counting)."""

    model_downgrade_usd: float
    prompt_caching_usd: float
    batch_processing_usd: float
    smart_routing_usd: float
    committed_capacity_usd: float


class ModelAlternative(BaseModel):
    """Eligible alternative model comparison."""

    provider: str
    model_id: str
    display_name: str
    quality_tier: QualityTier
    input_price_per_1m: float
    output_price_per_1m: float
    projected_monthly_cost: float
    monthly_savings_vs_current: float


class WorkloadOptimizationResult(BaseModel):
    """Full deterministic optimization result for a single workload."""

    workload_name: str
    monthly_requests: int
    monthly_input_tokens: int
    monthly_output_tokens: int
    current_model: CatalogModel
    recommended_model: CatalogModel
    recommendation_reason: str
    top_alternatives: list[ModelAlternative]
    current_monthly_cost: float
    optimized_monthly_cost: float
    monthly_savings: float
    annual_savings: float
    savings_pct: float
    savings_by_lever: LeverBreakdown
    trade_offs: list[str]
    assumptions: list[str]


class OptimizationResponse(BaseModel):
    """Aggregated deterministic optimization results across all workloads."""

    current_monthly_spend: float
    optimized_monthly_spend: float
    monthly_savings: float
    annual_savings: float
    savings_pct: float
    savings_by_lever: LeverBreakdown
    workloads: list[WorkloadOptimizationResult]


class SaveReportRequest(BaseModel):
    """Request to save a shareable report with optional lead capture."""

    optimization: OptimizationResponse
    email: str | None = Field(default=None, max_length=254)
    company_name: str | None = Field(default=None, max_length=120)
    role: str | None = Field(default=None, max_length=120)
    monthly_spend_band: str | None = Field(default=None, max_length=80)


class SaveReportResponse(BaseModel):
    """Response after saving a shareable report."""

    report_id: str
    share_path: str
    share_url: str
    created_at: str
    lead_saved: bool
    email_sent: bool
    email_status: str
    email_error: str | None = None


class PublicReportResponse(BaseModel):
    """Publicly shareable report payload (strictly excludes all private lead/PII fields)."""

    report_id: str
    created_at: str
    optimization: OptimizationResponse


class PriceDropSubscribeRequest(BaseModel):
    """Request for price-drop notifications when current setup is already efficient."""

    email: str = Field(min_length=3, max_length=254)
    company_name: str | None = Field(default=None, max_length=120)
    monthly_spend_band: str | None = Field(default=None, max_length=80)

"""Service layer integrating existing SmartRouter, CostTracker, BudgetManager, and TokenAnalytics."""

from __future__ import annotations

from backend.configs.catalog_loader import CatalogModel, load_model_catalog
from backend.src.core.config import get_settings
from backend.src.database.postgres import get_postgres_status
from backend.src.database.sqlite_manager import SQLiteManager
from backend.src.models.domain import ModelConfig, QualityTier, RoutingRequest
from backend.src.schemas.api_schemas import (
    CalculateRequest,
    CalculateResponse,
    HealthResponse,
    ManualWorkloadLine,
    ModelCostBreakdown,
    ModelPricingItem,
    OptimizationResponse,
    RecommendationItem,
    RecommendationRequest,
    RecommendationResponse,
    RouterClassifyRequest,
    RouterClassifyResponse,
    WorkloadInput,
    WorkloadValidationResponse,
)
from backend.src.services.analytics import TokenAnalytics
from backend.src.services.budget_manager import BudgetManager
from backend.src.services.router import SmartRouter
from backend.src.utils.cost_engine import optimize_workloads
from backend.src.utils.cost_math import DAYS_PER_MONTH, calculate_model_workload_cost


class OptimizerService:
    """Facade coordinating existing core engines for the FastAPI layer."""

    def __init__(self, db_manager: SQLiteManager | None = None) -> None:
        settings = get_settings()
        self.settings = settings
        self.db_manager = db_manager or SQLiteManager()
        self.router = SmartRouter(config_path=settings.routing_config_path)
        self.catalog: list[CatalogModel] = load_model_catalog(settings.model_catalog_path)
        self.budget_manager = BudgetManager(self.db_manager.tracker)
        self.analytics = TokenAnalytics(
            self.db_manager.tracker,
            config_path=settings.routing_config_path,
        )

    def get_health(self) -> HealthResponse:
        """Return service, database, and model-loading health status."""
        sqlite_ok = self.db_manager.health_check()
        pg_status = get_postgres_status()
        return HealthResponse(
            status="ok" if sqlite_ok else "degraded",
            app_name=self.settings.app_name,
            version=self.settings.app_version,
            environment=self.settings.environment,
            sqlite_ok=sqlite_ok,
            postgres_configured=pg_status.configured,
            postgres_provider=pg_status.provider,
            models_loaded=len(self.catalog),
        )

    def list_catalog_models(
        self,
        tier: QualityTier | None = None,
        provider: str | None = None,
        search: str | None = None,
    ) -> list[CatalogModel]:
        """List verified 6-provider catalog models with optional filters."""
        models = list(self.catalog)
        if tier:
            models = [m for m in models if m.quality_tier == tier]
        if provider:
            p_lower = provider.lower()
            models = [m for m in models if m.provider.lower() == p_lower]
        if search:
            q = search.lower().strip()
            models = [
                m
                for m in models
                if q in m.model_id.lower()
                or q in m.display_name.lower()
                or q in m.provider.lower()
            ]
        return models

    def get_catalog_pricing(self) -> list[ModelPricingItem]:
        """Return verified 6-provider pricing table."""
        return [
            ModelPricingItem(
                display_name=m.display_name,
                provider=m.provider,
                model_id=m.model_id,
                tier_role=m.tier_role,
                quality_tier=m.quality_tier,
                input_price_per_1m=m.input_price_per_1m,
                output_price_per_1m=m.output_price_per_1m,
                cached_input_price_per_1m=m.cached_input_price_per_1m,
                batch_input_price_per_1m=m.batch_input_price_per_1m,
                batch_output_price_per_1m=m.batch_output_price_per_1m,
                context_window=m.context_window,
                pricing_url=m.pricing_url,
                last_verified=m.last_verified,
                task_tiers=m.task_tiers,
            )
            for m in self.catalog
        ]

    def list_models(
        self,
        tier: QualityTier | None = None,
        provider: str | None = None,
    ) -> list[ModelConfig]:
        """List models from SmartRouter, optionally filtered by tier or provider."""
        models = self.router.get_available_models(tier=tier)
        if provider:
            provider_lower = provider.lower()
            models = [m for m in models if m.provider.lower() == provider_lower]
        return models

    def get_pricing(self) -> list[ModelPricingItem]:
        """Return normalized per-1K and per-1M pricing for all configured models."""
        return [
            ModelPricingItem(
                name=m.name,
                provider=m.provider,
                model_id=m.model_id,
                quality_tier=m.quality_tier,
                cost_per_1k_input=m.cost_per_1k_input,
                cost_per_1k_output=m.cost_per_1k_output,
                cost_per_1m_input=round(m.cost_per_1k_input * 1000, 4),
                cost_per_1m_output=round(m.cost_per_1k_output * 1000, 4),
                max_tokens=m.max_tokens,
            )
            for m in self.router.models
        ]

    def classify_and_route(self, payload: RouterClassifyRequest) -> RouterClassifyResponse:
        """Classify complexity and route a prompt using SmartRouter."""
        req = RoutingRequest(
            content=payload.content,
            complexity=payload.complexity,
            department=payload.department,
            project_id=payload.project_id,
            max_cost=payload.max_cost,
            required_quality=payload.required_quality,
        )
        decision = self.router.route(req)
        return RouterClassifyResponse(
            complexity=decision.complexity,
            quality_tier=decision.quality_tier,
            selected_model=decision.selected_model,
            estimated_cost=decision.estimated_cost,
            reason=decision.reason,
        )

    def validate_workload(self, workload: WorkloadInput) -> WorkloadValidationResponse:
        """Validate workload parameters and return normalized monthly volumes + warnings."""
        warnings: list[str] = []
        total_tokens_per_req = workload.avg_input_tokens + workload.avg_output_tokens
        max_model_context = max(m.max_tokens for m in self.router.models)

        if total_tokens_per_req > max_model_context:
            warnings.append(
                f"Per-request tokens ({total_tokens_per_req}) exceed largest configured "
                f"context window ({max_model_context})."
            )
        if workload.cache_hit_rate == 0 and workload.avg_input_tokens >= 1000:
            warnings.append(
                "Large input prompts with 0% cache hit rate could benefit from prompt caching."
            )
        if workload.daily_requests >= 10_000 and workload.batch_percentage == 0:
            warnings.append(
                "High request volume with 0% batching; consider batch processing for async tasks."
            )

        monthly_requests = workload.daily_requests * DAYS_PER_MONTH
        return WorkloadValidationResponse(
            valid=True,
            normalized_workload=workload,
            monthly_requests=monthly_requests,
            monthly_input_tokens=monthly_requests * workload.avg_input_tokens,
            monthly_output_tokens=monthly_requests * workload.avg_output_tokens,
            warnings=warnings,
        )

    def calculate_costs(self, payload: CalculateRequest) -> CalculateResponse:
        """Deterministically calculate workload costs across configured models."""
        workload = payload.workload
        if payload.model_ids:
            requested = set(payload.model_ids)
            models = [m for m in self.router.models if m.model_id in requested]
            if not models:
                raise ValueError(f"None of the requested model_ids were found: {payload.model_ids}")
        else:
            models = list(self.router.models)

        # Baseline: explicit model_id or most expensive model by output rate
        if payload.baseline_model_id:
            baseline_model = next(
                (m for m in self.router.models if m.model_id == payload.baseline_model_id),
                None,
            )
            if baseline_model is None:
                raise ValueError(f"Baseline model_id '{payload.baseline_model_id}' not found")
        else:
            baseline_model = max(self.router.models, key=lambda m: m.cost_per_1k_output)

        baseline_metrics = calculate_model_workload_cost(
            baseline_model,
            daily_requests=workload.daily_requests,
            avg_input_tokens=workload.avg_input_tokens,
            avg_output_tokens=workload.avg_output_tokens,
            cache_hit_rate=0.0,
            batch_percentage=0.0,
        )
        baseline_monthly_cost = baseline_metrics["monthly_cost"]

        total_tokens_per_req = workload.avg_input_tokens + workload.avg_output_tokens
        results: list[ModelCostBreakdown] = []

        for model in models:
            cost_data = calculate_model_workload_cost(
                model,
                daily_requests=workload.daily_requests,
                avg_input_tokens=workload.avg_input_tokens,
                avg_output_tokens=workload.avg_output_tokens,
                cache_hit_rate=workload.cache_hit_rate,
                batch_percentage=workload.batch_percentage,
            )
            monthly_cost = cost_data["monthly_cost"]
            savings_vs_baseline = round(baseline_monthly_cost - monthly_cost, 2)
            savings_pct = (
                round((savings_vs_baseline / baseline_monthly_cost) * 100, 2)
                if baseline_monthly_cost > 0
                else 0.0
            )
            within_budget = (
                monthly_cost <= workload.monthly_budget_usd
                if workload.monthly_budget_usd is not None
                else None
            )

            results.append(
                ModelCostBreakdown(
                    model_id=model.model_id,
                    name=model.name,
                    provider=model.provider,
                    quality_tier=model.quality_tier,
                    fits_context_window=total_tokens_per_req <= model.max_tokens,
                    within_budget=within_budget,
                    cost_per_request=cost_data["cost_per_request"],
                    daily_cost=cost_data["daily_cost"],
                    monthly_cost=monthly_cost,
                    annual_cost=cost_data["annual_cost"],
                    monthly_optimization_savings=cost_data["monthly_optimization_savings"],
                    savings_vs_baseline_monthly=savings_vs_baseline,
                    savings_vs_baseline_pct=savings_pct,
                )
            )

        results.sort(key=lambda item: item.monthly_cost)
        cheapest = results[0]

        return CalculateResponse(
            workload_name=workload.workload_name,
            baseline_model_id=baseline_model.model_id,
            baseline_monthly_cost=baseline_monthly_cost,
            cheapest_model_id=cheapest.model_id,
            cheapest_monthly_cost=cheapest.monthly_cost,
            results=results,
        )

    def recommend(self, payload: RecommendationRequest) -> RecommendationResponse:
        """Recommend an optimal model and cost-saving levers for a workload."""
        workload = payload.workload
        prompt_text = workload.sample_prompt or workload.workload_name
        routing_req = RoutingRequest(
            content=prompt_text,
            complexity=None if workload.sample_prompt else workload.complexity,
            required_quality=payload.required_quality,
        )
        decision = self.router.route(routing_req)
        selected = decision.selected_model

        calc = self.calculate_costs(
            CalculateRequest(workload=workload, model_ids=None, baseline_model_id=None)
        )
        selected_breakdown = next(
            (r for r in calc.results if r.model_id == selected.model_id),
            calc.results[0],
        )

        recommendations: list[RecommendationItem] = []

        if selected_breakdown.savings_vs_baseline_monthly > 0:
            recommendations.append(
                RecommendationItem(
                    category="routing",
                    title=f"Route {decision.complexity.value} workload to {selected.name}",
                    description=decision.reason,
                    estimated_monthly_savings_usd=selected_breakdown.savings_vs_baseline_monthly,
                )
            )

        if workload.cache_hit_rate < 0.3 and workload.avg_input_tokens >= 500:
            with_cache = calculate_model_workload_cost(
                selected,
                daily_requests=workload.daily_requests,
                avg_input_tokens=workload.avg_input_tokens,
                avg_output_tokens=workload.avg_output_tokens,
                cache_hit_rate=0.4,
                batch_percentage=workload.batch_percentage,
            )
            cache_savings = round(
                max(0.0, selected_breakdown.monthly_cost - with_cache["monthly_cost"]), 2
            )
            if cache_savings > 0:
                recommendations.append(
                    RecommendationItem(
                        category="caching",
                        title="Enable prompt caching (40% hit rate target)",
                        description="Repeated system prompts and context prefixes can cut input token costs.",
                        estimated_monthly_savings_usd=cache_savings,
                    )
                )

        if workload.batch_percentage < 0.25 and workload.daily_requests >= 1000:
            with_batch = calculate_model_workload_cost(
                selected,
                daily_requests=workload.daily_requests,
                avg_input_tokens=workload.avg_input_tokens,
                avg_output_tokens=workload.avg_output_tokens,
                cache_hit_rate=workload.cache_hit_rate,
                batch_percentage=0.5,
            )
            batch_savings = round(
                max(0.0, selected_breakdown.monthly_cost - with_batch["monthly_cost"]), 2
            )
            if batch_savings > 0:
                recommendations.append(
                    RecommendationItem(
                        category="batching",
                        title="Shift 50% of async volume to batch processing",
                        description="Non-interactive jobs (summaries, classifications) qualify for batch discounts.",
                        estimated_monthly_savings_usd=batch_savings,
                    )
                )

        if (
            workload.monthly_budget_usd is not None
            and selected_breakdown.monthly_cost > workload.monthly_budget_usd
        ):
            cheapest = calc.results[0]
            recommendations.append(
                RecommendationItem(
                    category="budget",
                    title="Budget threshold exceeded — consider economy fallback",
                    description=(
                        f"Projected cost (${selected_breakdown.monthly_cost:.2f}/mo) exceeds budget "
                        f"(${workload.monthly_budget_usd:.2f}/mo). Cheapest option is {cheapest.name} "
                        f"at ${cheapest.monthly_cost:.2f}/mo."
                    ),
                    estimated_monthly_savings_usd=round(
                        max(0.0, selected_breakdown.monthly_cost - cheapest.monthly_cost), 2
                    ),
                )
            )

        return RecommendationResponse(
            recommended_model=selected,
            routing_reason=decision.reason,
            projected_monthly_cost=selected_breakdown.monthly_cost,
            baseline_monthly_cost=calc.baseline_monthly_cost,
            potential_monthly_savings=selected_breakdown.savings_vs_baseline_monthly,
            recommendations=recommendations,
        )

    def optimize(self, workloads: list[ManualWorkloadLine]) -> OptimizationResponse:
        """Run deterministic 5-step optimization across workload lines."""
        return optimize_workloads(workloads, self.catalog)

    def get_historical_analytics(self) -> dict:
        """Return actual historical SQLite spend & savings separate from projections."""
        summary = self.db_manager.execute_locked(self.analytics.get_summary_stats)
        historical_savings = self.db_manager.execute_locked(
            self.analytics.savings_calculator
        )
        return {
            "scope": "actual_historical_usage",
            "summary": summary,
            "historical_routing_savings": historical_savings,
        }

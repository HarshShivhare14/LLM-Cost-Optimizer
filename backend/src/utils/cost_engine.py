"""Deterministic 5-step cost optimization engine (no LLM math or ranking)."""

from __future__ import annotations

from backend.configs.catalog_loader import CatalogModel
from backend.src.models.domain import QualityTier
from backend.src.schemas.api_schemas import (
    LeverBreakdown,
    ManualWorkloadLine,
    ModelAlternative,
    OptimizationResponse,
    QualityRequirement,
    TaskType,
    WorkloadOptimizationResult,
)

# Deterministic tier eligibility by user quality requirement
ELIGIBLE_TIERS: dict[QualityRequirement, set[QualityTier]] = {
    QualityRequirement.MUST_STAY_FRONTIER: {QualityTier.PREMIUM},
    QualityRequirement.GOOD_ENOUGH: {QualityTier.STANDARD, QualityTier.PREMIUM},
    QualityRequirement.CHEAPEST_THAT_WORKS: {
        QualityTier.ECONOMY,
        QualityTier.STANDARD,
        QualityTier.PREMIUM,
    },
}

# Deterministic assumed easy-request split by task_type for Smart Routing estimates
ASSUMED_EASY_SPLIT_BY_TASK: dict[TaskType, tuple[float, str]] = {
    TaskType.CHAT: (0.40, "Support and chat traffic typically includes ~40% routine greetings, FAQs, and simple lookups."),
    TaskType.CLASSIFICATION: (0.50, "Classification/extraction tasks typically have ~50% straightforward single-label inputs."),
    TaskType.SUMMARIZATION: (0.30, "Short-document summarization (~30% of volume) can safely use economy models."),
    TaskType.RAG_QA: (0.35, "Factoid single-hop RAG queries (~35% of volume) do not require frontier reasoning."),
    TaskType.CODE_GENERATION: (0.15, "Boilerplate/autocomplete requests (~15% of volume) can route to smaller models."),
    TaskType.AGENTIC: (0.10, "Only simple tool-call formatting steps (~10% of volume) are eligible for economy routing."),
}

CACHE_HIT_ASSUMPTION = 0.90  # 90% cache read / 10% cache write on repeated prefix
ANTHROPIC_CACHE_WRITE_MULTIPLIER = 1.25  # 5-min TTL write premium per Anthropic docs
COMMITTED_CAPACITY_DISCOUNT = 0.20  # Meterline assignment assumption (20% flat discount)


def _compute_list_cost(model: CatalogModel, input_tokens: int, output_tokens: int) -> float:
    return (input_tokens / 1_000_000.0) * model.input_price_per_1m + (
        output_tokens / 1_000_000.0
    ) * model.output_price_per_1m


def _is_model_eligible(
    model: CatalogModel,
    workload: ManualWorkloadLine,
) -> bool:
    allowed_tiers = ELIGIBLE_TIERS[workload.quality_requirement]
    task_tier = model.task_tiers.get(workload.task_type.value, model.quality_tier)
    fits_context = (workload.avg_input_tokens + workload.avg_output_tokens) <= model.context_window
    return task_tier in allowed_tiers and fits_context


def optimize_workload(
    workload: ManualWorkloadLine,
    catalog: list[CatalogModel],
) -> WorkloadOptimizationResult:
    """Run the deterministic 5-step optimization pipeline for a single workload line.

    Strict order to prevent double counting:
      1. Quality-compatible model selection (Model Downgrade)
      2. Prompt Caching on the selected model
      3. Batch Processing on remaining post-cache spend
      4. Smart Routing on remaining non-batched eligible spend
      5. Meterline Committed Capacity (20% assumption) on remaining spend
    """
    model_map = {m.model_id: m for m in catalog}
    current_model = model_map.get(workload.model_id)
    if current_model is None:
        raise ValueError(
            f"Pricing missing: model '{workload.model_id}' not found in verified model catalog."
        )

    monthly_input_tokens = workload.monthly_requests * workload.avg_input_tokens
    monthly_output_tokens = workload.monthly_requests * workload.avg_output_tokens

    # Step 0: Current monthly cost (list price on current model)
    current_monthly_cost = _compute_list_cost(
        current_model, monthly_input_tokens, monthly_output_tokens
    )

    # Zero-usage guard
    if workload.monthly_requests == 0 or current_monthly_cost == 0.0:
        zero_levers = LeverBreakdown(
            model_downgrade_usd=0.0,
            prompt_caching_usd=0.0,
            batch_processing_usd=0.0,
            smart_routing_usd=0.0,
            committed_capacity_usd=0.0,
        )
        return WorkloadOptimizationResult(
            workload_name=workload.workload_name,
            monthly_requests=workload.monthly_requests,
            monthly_input_tokens=monthly_input_tokens,
            monthly_output_tokens=monthly_output_tokens,
            current_model=current_model,
            recommended_model=current_model,
            recommendation_reason="Zero usage or zero current spend; no optimization needed.",
            top_alternatives=[],
            current_monthly_cost=0.0,
            optimized_monthly_cost=0.0,
            monthly_savings=0.0,
            annual_savings=0.0,
            savings_pct=0.0,
            savings_by_lever=zero_levers,
            trade_offs=["No traffic volume to optimize."],
            assumptions=["Zero usage workload."],
        )

    # --- STEP 1: Model Downgrade (Quality-Compatible Selection) ---
    eligible_models = [m for m in catalog if _is_model_eligible(m, workload)]
    eligible_ranked = sorted(
        eligible_models,
        key=lambda m: _compute_list_cost(m, monthly_input_tokens, monthly_output_tokens),
    )

    cheapest_eligible = eligible_ranked[0] if eligible_ranked else current_model
    cheapest_eligible_cost = _compute_list_cost(
        cheapest_eligible, monthly_input_tokens, monthly_output_tokens
    )

    if cheapest_eligible.model_id != current_model.model_id and cheapest_eligible_cost < current_monthly_cost:
        recommended_model = cheapest_eligible
        post_downgrade_cost = cheapest_eligible_cost
        downgrade_savings = current_monthly_cost - post_downgrade_cost
        rec_reason = (
            f"Switched from {current_model.display_name} to {recommended_model.display_name}, "
            f"the cheapest verified model meeting '{workload.quality_requirement.value}' for "
            f"'{workload.task_type.value}' tasks."
        )
    else:
        recommended_model = current_model
        post_downgrade_cost = current_monthly_cost
        downgrade_savings = 0.0
        rec_reason = (
            f"Kept {current_model.display_name}; it is already the lowest-cost model meeting "
            f"your '{workload.quality_requirement.value}' requirement."
        )

    # Top 3 eligible alternatives (excluding current model)
    top_alternatives: list[ModelAlternative] = []
    for alt in eligible_ranked:
        if alt.model_id == current_model.model_id:
            continue
        alt_cost = _compute_list_cost(alt, monthly_input_tokens, monthly_output_tokens)
        top_alternatives.append(
            ModelAlternative(
                provider=alt.provider,
                model_id=alt.model_id,
                display_name=alt.display_name,
                quality_tier=alt.task_tiers.get(workload.task_type.value, alt.quality_tier),
                input_price_per_1m=alt.input_price_per_1m,
                output_price_per_1m=alt.output_price_per_1m,
                projected_monthly_cost=round(alt_cost, 4),
                monthly_savings_vs_current=round(current_monthly_cost - alt_cost, 4),
            )
        )
        if len(top_alternatives) >= 3:
            break

    # --- STEP 2: Prompt Caching (on recommended_model ONLY) ---
    assumptions: list[str] = []
    trade_offs: list[str] = []
    caching_savings = 0.0
    uncached_input_tokens = float(monthly_input_tokens)
    cached_input_cost = 0.0

    if workload.repeated_prefix_pct > 0 and recommended_model.cached_input_price_per_1m is not None:
        prefix_fraction = workload.repeated_prefix_pct / 100.0
        cache_eligible_tokens = monthly_input_tokens * prefix_fraction
        uncached_input_tokens = monthly_input_tokens - cache_eligible_tokens

        write_multiplier = (
            ANTHROPIC_CACHE_WRITE_MULTIPLIER
            if recommended_model.provider == "anthropic"
            else 1.0
        )
        cache_read_tokens = cache_eligible_tokens * CACHE_HIT_ASSUMPTION
        cache_write_tokens = cache_eligible_tokens * (1.0 - CACHE_HIT_ASSUMPTION)

        cached_input_cost = (
            (cache_read_tokens / 1_000_000.0) * recommended_model.cached_input_price_per_1m
            + (cache_write_tokens / 1_000_000.0)
            * (recommended_model.input_price_per_1m * write_multiplier)
        )
        uncached_input_cost = (uncached_input_tokens / 1_000_000.0) * recommended_model.input_price_per_1m
        output_cost = (monthly_output_tokens / 1_000_000.0) * recommended_model.output_price_per_1m
        post_cache_cost = cached_input_cost + uncached_input_cost + output_cost

        if post_cache_cost < post_downgrade_cost:
            caching_savings = post_downgrade_cost - post_cache_cost
        else:
            post_cache_cost = post_downgrade_cost
        assumptions.append(
            f"Prompt caching assumes {int(CACHE_HIT_ASSUMPTION * 100)}% cache hits and "
            f"{int((1 - CACHE_HIT_ASSUMPTION) * 100)}% cache writes on the {workload.repeated_prefix_pct:.0f}% repeated prefix."
        )
    else:
        post_cache_cost = post_downgrade_cost
        if workload.repeated_prefix_pct > 0:
            assumptions.append(
                f"Prompt caching not applied: {recommended_model.display_name} does not offer discounted cache pricing."
            )

    # --- STEP 3: Batch Processing (on post-cache spend) ---
    batch_savings = 0.0
    batch_fraction = workload.batch_eligible_pct / 100.0
    if (
        batch_fraction > 0
        and recommended_model.batch_input_price_per_1m is not None
        and recommended_model.batch_output_price_per_1m is not None
    ):
        # Apply batch rates proportionally to the batched fraction of remaining list-rate tokens
        # (non-cached input + output) so caching and batching never double-count.
        batched_uncached_input_list = (
            (uncached_input_tokens * batch_fraction) / 1_000_000.0
        ) * recommended_model.input_price_per_1m
        batched_uncached_input_batch = (
            (uncached_input_tokens * batch_fraction) / 1_000_000.0
        ) * recommended_model.batch_input_price_per_1m

        batched_output_list = (
            (monthly_output_tokens * batch_fraction) / 1_000_000.0
        ) * recommended_model.output_price_per_1m
        batched_output_batch = (
            (monthly_output_tokens * batch_fraction) / 1_000_000.0
        ) * recommended_model.batch_output_price_per_1m

        batch_savings = max(
            0.0,
            (batched_uncached_input_list - batched_uncached_input_batch)
            + (batched_output_list - batched_output_batch),
        )
        post_batch_cost = post_cache_cost - batch_savings
        trade_offs.append(
            f"Batch API ({workload.batch_eligible_pct:.0f}% of traffic) introduces up to 24-hour async turnaround."
        )
    else:
        post_batch_cost = post_cache_cost
        if batch_fraction > 0:
            assumptions.append(
                f"Batch pricing not applied: {recommended_model.display_name} has no documented Batch API discount."
            )

    # --- STEP 4: Smart Routing (Estimated, on remaining non-batched traffic) ---
    routing_savings = 0.0
    easy_pct, split_reason = ASSUMED_EASY_SPLIT_BY_TASK[workload.task_type]
    non_batched_fraction = 1.0 - batch_fraction
    recommended_task_tier = recommended_model.task_tiers.get(
        workload.task_type.value, recommended_model.quality_tier
    )

    if (
        workload.quality_requirement != QualityRequirement.MUST_STAY_FRONTIER
        and recommended_task_tier != QualityTier.ECONOMY
        and non_batched_fraction > 0
    ):
        economy_models = [
            m
            for m in catalog
            if m.task_tiers.get(workload.task_type.value, m.quality_tier) == QualityTier.ECONOMY
            and (workload.avg_input_tokens + workload.avg_output_tokens) <= m.context_window
        ]
        if economy_models:
            cheapest_economy = min(
                economy_models,
                key=lambda m: _compute_list_cost(m, monthly_input_tokens, monthly_output_tokens),
            )
            economy_full_cost = _compute_list_cost(
                cheapest_economy, monthly_input_tokens, monthly_output_tokens
            )
            # Only route the easy_pct of the remaining non-batched portion of post_batch_cost
            eligible_routing_base = post_batch_cost * non_batched_fraction
            current_easy_slice_cost = eligible_routing_base * easy_pct
            economy_easy_slice_cost = economy_full_cost * non_batched_fraction * easy_pct

            if economy_easy_slice_cost < current_easy_slice_cost:
                routing_savings = current_easy_slice_cost - economy_easy_slice_cost
                assumptions.append(
                    f"[Estimated] Smart Routing assumes {int(easy_pct * 100)}% easy requests "
                    f"({split_reason}) routed to {cheapest_economy.display_name}; remaining "
                    f"{int((1 - easy_pct) * 100)}% stay on {recommended_model.display_name}."
                )
    post_routing_cost = post_batch_cost - routing_savings

    # --- STEP 5: Meterline Committed Capacity (20% Assignment Assumption) ---
    committed_capacity_savings = post_routing_cost * COMMITTED_CAPACITY_DISCOUNT
    optimized_monthly_cost = post_routing_cost - committed_capacity_savings
    assumptions.append(
        "Committed Capacity (20% flat discount on remaining spend) is a Meterline assignment assumption, not a confirmed provider offer."
    )

    if recommended_model.model_id != current_model.model_id:
        trade_offs.append(
            f"Switching from {current_model.display_name} to {recommended_model.display_name} "
            f"requires prompt regression testing before production cutover."
        )

    total_monthly_savings = current_monthly_cost - optimized_monthly_cost
    savings_pct = (
        (total_monthly_savings / current_monthly_cost) * 100.0 if current_monthly_cost > 0 else 0.0
    )

    levers = LeverBreakdown(
        model_downgrade_usd=round(downgrade_savings, 4),
        prompt_caching_usd=round(caching_savings, 4),
        batch_processing_usd=round(batch_savings, 4),
        smart_routing_usd=round(routing_savings, 4),
        committed_capacity_usd=round(committed_capacity_savings, 4),
    )

    return WorkloadOptimizationResult(
        workload_name=workload.workload_name,
        monthly_requests=workload.monthly_requests,
        monthly_input_tokens=monthly_input_tokens,
        monthly_output_tokens=monthly_output_tokens,
        current_model=current_model,
        recommended_model=recommended_model,
        recommendation_reason=rec_reason,
        top_alternatives=top_alternatives,
        current_monthly_cost=round(current_monthly_cost, 4),
        optimized_monthly_cost=round(optimized_monthly_cost, 4),
        monthly_savings=round(total_monthly_savings, 4),
        annual_savings=round(total_monthly_savings * 12.0, 2),
        savings_pct=round(savings_pct, 2),
        savings_by_lever=levers,
        trade_offs=trade_offs,
        assumptions=assumptions,
    )


def optimize_workloads(
    workloads: list[ManualWorkloadLine],
    catalog: list[CatalogModel],
) -> OptimizationResponse:
    """Aggregate deterministic 5-step optimization results across all workload lines."""
    if not workloads:
        raise ValueError("At least one workload line is required for optimization.")

    results = [optimize_workload(w, catalog) for w in workloads]
    current_total = round(sum(r.current_monthly_cost for r in results), 4)
    optimized_total = round(sum(r.optimized_monthly_cost for r in results), 4)
    monthly_savings = round(current_total - optimized_total, 4)
    annual_savings = round(monthly_savings * 12.0, 2)
    savings_pct = round((monthly_savings / current_total) * 100.0, 2) if current_total > 0 else 0.0

    total_levers = LeverBreakdown(
        model_downgrade_usd=round(sum(r.savings_by_lever.model_downgrade_usd for r in results), 4),
        prompt_caching_usd=round(sum(r.savings_by_lever.prompt_caching_usd for r in results), 4),
        batch_processing_usd=round(sum(r.savings_by_lever.batch_processing_usd for r in results), 4),
        smart_routing_usd=round(sum(r.savings_by_lever.smart_routing_usd for r in results), 4),
        committed_capacity_usd=round(
            sum(r.savings_by_lever.committed_capacity_usd for r in results), 4
        ),
    )

    return OptimizationResponse(
        current_monthly_spend=current_total,
        optimized_monthly_spend=optimized_total,
        monthly_savings=monthly_savings,
        annual_savings=annual_savings,
        savings_pct=savings_pct,
        savings_by_lever=total_levers,
        workloads=results,
    )

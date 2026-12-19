# Test Suite Documentation (`TESTS.md`)

## 1. Legacy Core Engine Tests (`tests/` — 65 tests)
- `tests/test_router.py` — `SmartRouter` complexity classification, tier mapping, fallback chain, `max_cost` constraint, and model filtering.
- `tests/test_cost_tracker.py` — `CostTracker` SQLite logging, batch inserts, department/project/model/daily aggregations.
- `tests/test_budget_manager.py` — `BudgetManager` weekly/monthly budgets, warning/critical/exceeded status, alerts, and linear spend forecasting.
- `tests/test_analytics.py` — `TokenAnalytics` token usage, cost trends, efficiency metrics, savings calculator, utilization rates, and summary stats.

## 2. Backend API, Catalog, AI Intake & Safety Tests (`backend/tests/test_api.py` — 12 tests)
- `test_health_endpoint`
- `test_six_provider_catalog_and_filters`
- `test_pricing_validation_endpoint`
- `test_router_classify_simple_and_complex`
- `test_router_classify_validation_and_budget_error`
- `test_workload_creation_multiple_lines_and_invalid_input`
- `test_calculate_and_recommendations_endpoints`
- `test_ai_intake_valid_json_and_missing_fields`
- `test_ai_intake_invalid_json_and_schema_fallback`
- `test_ai_intake_failure_timeout_and_daily_cap_fallback`
- `test_ai_intake_endpoint_works_without_api_key`
- `test_sqlite_manager_concurrent_writes`

## 3. Deterministic Cost Engine Tests (`backend/tests/test_cost_engine.py` — 9 tests)
- `test_current_cost_accuracy` — Exact `monthly_requests * avg_tokens * price_per_1m` math.
- `test_model_downgrade_accuracy_respects_quality_requirement` — Quality-compatible downgrade selection without violating `must_stay_frontier`.
- `test_caching_calculation` — Prompt caching savings with provider-specific write/read rules on the selected model.
- `test_batch_calculation` — Batch API savings on 24-hour eligible traffic.
- `test_routing_savings` — Estimated smart routing savings on remaining non-batched traffic.
- `test_double_count_prevention_invariant` — Mathematical proof that sequential lever savings sum to `monthly_savings` and `current_monthly_cost - sum_of_levers == optimized_monthly_cost`.
- `test_unsupported_optimization_returns_zero_for_lever` — Unsupported caching/batching returns `$0.00`.
- `test_zero_usage_returns_zero_cost_and_zero_savings` — Zero requests yields `$0.00` spend and `$0.00` savings.
- `test_missing_pricing_raises_value_error_and_api_returns_400` — Unknown model IDs fail loudly instead of inventing prices.

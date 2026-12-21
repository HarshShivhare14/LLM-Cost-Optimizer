# Test Suite Documentation (`TESTS.md`)

## How to Run All Tests
```powershell
# Backend + AI pytest suite (92 tests)
uv run python -m pytest backend/tests/ ai/tests/ -v --tb=short

# Python linter
uv run ruff check backend/ ai/

# Frontend lint, unit tests, typecheck, and build
cd frontend
npm run lint
node --test tests/workloadValidation.test.mjs
npx tsc --noEmit
npm run build
```

---

## 1. Legacy Core Engine Tests (`backend/tests/` — 65 tests)
- `backend/tests/test_router.py` (19 tests) — `SmartRouter` complexity classification, tier mapping, fallback chain, `max_cost` constraint, and model filtering.
- `backend/tests/test_cost_tracker.py` (14 tests) — `CostTracker` SQLite logging, batch inserts, department/project/model/daily aggregations.
- `backend/tests/test_budget_manager.py` (17 tests) — `BudgetManager` weekly/monthly budgets, warning/critical/exceeded status, alerts, and linear spend forecasting.
- `backend/tests/test_analytics.py` (15 tests) — `TokenAnalytics` token usage, cost trends, efficiency metrics, savings calculator, utilization rates, and summary stats.

## 2. Backend API, Catalog & SQLite Concurrency (`backend/tests/test_api.py` — 10 tests)
- `test_health_endpoint`, `test_six_provider_catalog_and_filters`, `test_pricing_validation_endpoint`, `test_router_classify_simple_and_complex`, `test_router_classify_validation_and_budget_error`, `test_workload_creation_multiple_lines_and_invalid_input`, `test_calculate_and_recommendations_endpoints`, `test_ai_intake_endpoint_works_without_api_key`, `test_ai_intake_cors_preflight_and_end_to_end_parse_to_optimize`, `test_sqlite_manager_concurrent_writes`.

## 3. Deterministic Cost Engine (`backend/tests/test_cost_engine.py` — 9 tests)
- `test_current_cost_accuracy`, `test_model_downgrade_accuracy_respects_quality_requirement`, `test_caching_calculation`, `test_batch_calculation`, `test_routing_savings`, `test_double_count_prevention_invariant`, `test_unsupported_optimization_returns_zero_for_lever`, `test_zero_usage_returns_zero_cost_and_zero_savings`, `test_missing_pricing_raises_value_error_and_api_returns_400`.

## 4. Shareable Reports, Lead Privacy & Email (`backend/tests/test_reports_and_email.py` — 4 tests)
- `test_save_report_hides_private_lead_info_on_public_endpoint`, `test_email_failure_and_success_states_are_honest`, `test_public_report_not_found_returns_404`, `test_price_drop_subscription`.

## 5. Independent AI Module (`ai/tests/test_ai_intake.py` — 4 tests)
- `test_ai_intake_valid_json_and_missing_fields`, `test_ai_intake_invalid_json_and_schema_fallback`, `test_ai_intake_failure_timeout_and_daily_cap_fallback`, `test_ai_intake_disabled_or_missing_key_fallback`.

## 6. Frontend Unit Tests (`frontend/tests/workloadValidation.test.mjs` — 3 tests)
- `validates complete 9-field workload line`, `rejects invalid percentages and non-positive requests`, `maps optimization levers to Recharts series without committed capacity double-count`.

# Project Audit — LLM Cost Optimizer

**Audit Date:** 2026-12-19  
**Baseline Test Run:** `65/65` pytest tests passing (`.\.venv\Scripts\python.exe -m pytest tests/ -v --tb=short` — `65 passed in 2.17s`).  
**Runtime Environment:** Python `3.12.15` via `uv` (`pyproject.toml` requires `>=3.12`).

---

## 1. Existing Repository Inventory

| Path | Role | Status | Notes |
| :--- | :--- | :--- | :--- |
| `src/models.py` | Pydantic domain models & enums (`QualityTier`, `Complexity`, `AlertType`, `BudgetPeriod`, `ModelConfig`, `RoutingRequest`, `RoutingDecision`, `UsageRecord`, `BudgetAlert`, `BudgetConfig`, `CostSummary`) | Complete | Clean Pydantic v2 models; `ModelConfig.estimate_cost()` provides deterministic per-1K token math. |
| `src/router.py` | Heuristic prompt classifier & cost-aware model selector (`SmartRouter`) | Complete | `classify_complexity()`, `route()`, `route_text()`, `get_available_models()`, `_get_cheapest_model()`, `_calculate_quality_score()`. |
| `src/cost_tracker.py` | SQLite usage persistence & aggregation (`CostTracker`) | Complete (1 bug fixed) | Stores `usage_records` in SQLite (`:memory:` or file path). Fixed `sqlite3.connect(..., check_same_thread=False)` for Streamlit/multi-thread safety. |
| `src/budget_manager.py` | Department/project budgets, threshold alerts, linear spend forecasting (`BudgetManager`) | Complete (in-memory config) | `set_budget()`, `check_budget()`, `check_all_budgets()`, `generate_alerts()`, `forecast_spend()`. Budget configs are in-memory (`_budgets` dict), not persisted to DB. |
| `src/analytics.py` | Usage breakdowns, cost trends, efficiency & savings (`TokenAnalytics`) | Complete | `token_usage_by_model()`, `token_usage_by_department()`, `cost_trends()`, `efficiency_metrics()`, `savings_calculator()`, `model_utilization_rates()`, `get_summary_stats()`. |
| `src/app.py` | Streamlit dashboard (`get_services`, `generate_sample_data`, 5 render tabs) | Complete (demo-only) | Uses `@st.cache_resource` + synthetic 30-day sample data. Not decoupled from backend; no REST API calls. |
| `configs/routing_config.yaml` | Model catalog, pricing, routing rules, fallback chain, complexity thresholds, budget defaults | Complete (static) | 5 models across `google`, `openai`, `anthropic`. No prompt caching or batch pricing fields yet. |
| `tests/` | Unit tests (`test_analytics.py`, `test_budget_manager.py`, `test_cost_tracker.py`, `test_router.py`) | Complete | 65/65 passing. `src/app.py` is omitted from coverage in `pyproject.toml`. |
| `pyproject.toml` | Dependencies & tooling (`pydantic`, `pyyaml`, `fastapi`, `uvicorn`, `streamlit`, `pandas`, `plotly`, `rich`, `pytest`, `ruff`) | Complete | Note: `fastapi` and `uvicorn` were declared as dependencies, but no FastAPI app existed yet. |
| `.env.example` | Environment variable template | Partial | Only lists `GEMINI_API_KEY=` (unused by current code). Missing DB, CORS, Supabase/Postgres, and logging settings. |
| `.github/workflows/ci.yml` | GitHub Actions CI | Complete for Python | Runs `ruff check`, `ruff format --check`, and `pytest tests/`. Needs extension for `backend/` and `frontend/`. |
| `README.md` & `Makefile` | Documentation and task runner | Complete for legacy `src/` | Targets `src/` and Streamlit (`uv run streamlit run src/app.py`). |

---

## 2. Classification Summary

### Already Complete
- Deterministic per-1K token cost math (`ModelConfig.estimate_cost` in `src/models.py`).
- Heuristic complexity classification & fallback tier routing (`SmartRouter` in `src/router.py`).
- SQLite usage logging and SQL aggregation queries (`CostTracker` in `src/cost_tracker.py`).
- Budget threshold alerting and linear spend forecasting (`BudgetManager` in `src/budget_manager.py`).
- Savings & efficiency analytics (`TokenAnalytics` in `src/analytics.py`).
- 65 unit tests covering all 4 core backend modules.

### Partially Implemented
- **Database concurrency & persistence:** `CostTracker` supports SQLite file paths, but `app.py` uses `:memory:` and `BudgetManager` stores budgets only in memory.
- **API & Web Stack:** `fastapi` and `uvicorn` are in `pyproject.toml`, but no HTTP API, schemas, middleware, or Next.js frontend existed.
- **Configuration & Pricing:** `configs/routing_config.yaml` has 5 models with standard input/output rates, but lacks caching discounts, batch API discounts, and expanded provider catalogs.

### Missing
- FastAPI REST API (`backend/`) exposing health, models, pricing, routing classification, workload validation, deterministic calculation, and recommendations.
- Plain-English AI workload intake parser (translating natural-language descriptions into structured workload parameters).
- Deterministic workload-level cost engine (monthly/annual projections across workloads, caching, batching, and routing scenarios).
- Next.js + React + TypeScript + Tailwind CSS frontend (`frontend/`).
- Lead capture & persistent storage (PostgreSQL / Supabase).
- Shareable result URLs (persisted report IDs / slugs).

### Broken / Verified Issues
- **Fixed during audit:** `src/cost_tracker.py` line 38 raised `sqlite3.ProgrammingError: SQLite objects created in a thread can only be used in that same thread` under Streamlit `@st.cache_resource` reruns. Resolved with `check_same_thread=False`.
- **Environment note:** `.venv` initially targeted Python 3.15 (missing prebuilt wheels for `pyarrow`); recreated with Python `3.12.15` to match `pyproject.toml`.

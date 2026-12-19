# Feature Gap Analysis — Existing Project vs. Meterline Assignment

This document maps the **6 mandatory Meterline assignment features** and supporting platform requirements against the existing `src/` codebase.

---

## 1. Mandatory Features Comparison

| # | Meterline Feature | Status | Existing Files & Functions | What Exists vs. What Is Missing |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Workload Input** | Partial | `src/models.py` (`RoutingRequest`, `UsageRecord`), `src/app.py` (`render_router_demo`) | **Exists:** Single-prompt input (`content`, `max_cost`, `required_quality`).<br>**Missing:** Structured workload parameters (daily/monthly request volume, avg input/output tokens, caching hit rate, batch percentage, latency sensitivity, multi-step/agentic multipliers) and validation endpoint (`POST /api/workloads/validate`). |
| **2** | **Plain-English AI Workload Intake** | Partial | `src/router.py` (`SmartRouter.classify_complexity`, `SmartRouter.route_text`) | **Exists:** Heuristic text complexity classification (`simple`, `moderate`, `complex`).<br>**Missing:** Natural-language workload extractor that converts a plain-English description (e.g., *"50k customer support chats/day with 800 input tokens"*) into structured workload parameters for the cost engine. |
| **3** | **Deterministic Cost Engine** | Partial | `src/models.py` (`ModelConfig.estimate_cost`), `src/analytics.py` (`TokenAnalytics.savings_calculator`), `src/budget_manager.py` (`BudgetManager.forecast_spend`) | **Exists:** Single-request token cost math (`(in/1000)*in_rate + (out/1000)*out_rate`), historical baseline savings, linear spend projection.<br>**Missing:** Workload-scale deterministic calculator (`POST /api/calculate`) computing per-model daily/monthly/annual costs, caching savings, batch discounts, and optimal routing mixes (`POST /api/recommendations`). |
| **4** | **Results Page** | Partial (Streamlit only) | `src/app.py` (`render_cost_overview`, `render_department_breakdown`, `render_budget_status`, `render_savings_report`) | **Exists:** 5-tab Streamlit dashboard with Plotly charts using synthetic demo data.<br>**Missing:** Modern Next.js + React + TypeScript + Tailwind CSS results page displaying live calculation outputs, model comparisons, breakdown charts, and optimization recommendations. |
| **5** | **Lead Capture and Storage** | Missing | None | **Missing:** Lead capture form/API (name, email, company, role, workload snapshot) and persistent PostgreSQL/Supabase storage. |
| **6** | **Shareable Result URL** | Missing | None | **Missing:** Persisting calculated report snapshots with a unique ID/slug in PostgreSQL/Supabase and rendering `/results/[id]` in Next.js. |

---

## 2. Platform & Technical Requirements Gap

| Area | Existing Implementation | Gap / Action Required |
| :--- | :--- | :--- |
| **Model Providers & Pricing** | `configs/routing_config.yaml` has 5 models (`google`, `openai`, `anthropic`) with `cost_per_1k_input` and `cost_per_1k_output`. | Expose via `GET /api/models` and `GET /api/pricing`. Add support for cached input pricing, batch API discounts, and additional provider tiers in later phases. |
| **Caching & Batch Processing** | Not modeled in `ModelConfig` or `routing_config.yaml`. | Add optional `cache_hit_rate` and `batch_percentage` to workload validation/calculation schemas in `backend/app/schemas/` and deterministic math in calculation service. |
| **Routing** | `SmartRouter` (`src/router.py`) handles complexity classification, tier mapping, `max_cost`, and `fallback_chain`. | Reuse `SmartRouter` directly in `POST /api/router/classify` and `POST /api/recommendations`. |
| **Testing** | 65/65 unit tests in `tests/` for `src/`. | Keep all 65 tests passing; add `backend/tests/` for FastAPI endpoints, Pydantic validation, and concurrency. |
| **Security & Concurrency** | `.env.example` has `GEMINI_API_KEY`; `CostTracker` fixed for `check_same_thread=False`. | Add thread lock around SQLite writes, CORS allowlist, input validation via Pydantic, no hardcoded secrets, and structured error responses. |
| **Documentation & Deployment** | `README.md`, `Makefile`, `.github/workflows/ci.yml`. | Add FastAPI Swagger (`/docs`), independent `backend/requirements.txt` & `frontend/package.json`, and updated architecture docs. |

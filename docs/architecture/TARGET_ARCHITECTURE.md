# Target Architecture — LLM Cost Optimizer

## 1. Repository Layout

The project is organized into two independent applications (`frontend/` and `backend/`) while preserving the legacy `src/`, `tests/`, `configs/`, and Streamlit dashboard (`src/app.py`) until full migration is complete:

```text
llm-cost-optimizer-main/
  backend/                    # FastAPI REST API + business logic integration
    app/
      main.py                 # FastAPI app, CORS, logging middleware, exception handlers
      api/                    # Route handlers (/api/health, /api/models, /api/pricing, etc.)
      core/                   # Settings/env config, logging, exception definitions
      services/               # Wrappers/services reusing src/ (SmartRouter, CostTracker, etc.)
      models/                 # Domain/DB model helpers
      schemas/                # Pydantic request/response schemas
      db/                     # SQLite concurrency-safe manager + PostgreSQL/Supabase prep
      config/                 # Config loader pointing to configs/routing_config.yaml
      utils/                  # Shared helpers (e.g., deterministic calculation helpers)
    tests/                    # FastAPI endpoint & service tests
    data/                     # Local SQLite storage directory
    requirements.txt          # Independent backend Python dependencies
    .env.example              # Backend environment template
  frontend/                   # Next.js + React + TypeScript + Tailwind CSS
    src/app/                  # App Router pages & layouts
    package.json              # Independent frontend Node dependencies
    tsconfig.json
    tailwind.config.ts
    next.config.ts
    .env.example
  src/                        # Preserved core Python engine + Streamlit app
  tests/                      # Preserved 65/65 unit tests
  configs/                    # Preserved routing_config.yaml (single source of truth)
  .github/                    # CI workflows
  PROJECT_AUDIT.md
  FEATURE_GAP_ANALYSIS.md
  TARGET_ARCHITECTURE.md
  README.md
```

---

## 2. Backend Architecture (`backend/`)

1. **Zero-Duplication Core Reuse:**
   - `backend/app/services/` imports and wraps `SmartRouter`, `CostTracker`, `BudgetManager`, and `TokenAnalytics` from `src/` so existing tested logic is never duplicated or diverged.
2. **API Layer (`backend/app/api/`):**
   - `GET /api/health` — Service health, DB connectivity, and loaded model count.
   - `GET /api/models` — Available models (filterable by `tier` or `provider`).
   - `GET /api/pricing` — Normalized per-1K and per-1M token pricing table.
   - `POST /api/router/classify` — Classifies prompt complexity and returns `RoutingDecision` via `SmartRouter`.
   - `POST /api/workloads/validate` — Validates structured workload parameters (volume, tokens, caching, batching).
   - `POST /api/calculate` — Deterministic cost calculation across models (monthly/annual projections, caching & batching adjustments).
   - `POST /api/recommendations` — Combines `SmartRouter` and cost comparisons to recommend optimal model/tier/caching/batching strategies.
3. **Database Strategy (`backend/app/db/`):**
   - **SQLite (`CostTracker`):** Thread-safe wrapper with `check_same_thread=False` and `threading.RLock()` for concurrent FastAPI requests.
   - **PostgreSQL / Supabase (Prepared):** `DatabaseSettings` and repository interface prepared for Phase 2+ persistent shared reports (`reports`) and lead capture (`leads`).

---

## 3. Frontend Architecture (`frontend/`)

- **Stack:** Next.js (App Router), React, TypeScript, Tailwind CSS.
- **Integration:** Communicates with FastAPI over HTTP (`NEXT_PUBLIC_API_URL`, default `http://localhost:8000`).
- **Phase 1 Scope:** Independent project scaffold, dependency manifest, environment config, and base page ready for Phase 2 UI implementation.

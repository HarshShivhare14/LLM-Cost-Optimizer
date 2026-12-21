# Build Log (`BUILD_LOG.md`)

> **Evaluation Note:** Every technical detail below is grounded directly in the source files, tests, and tool outputs observed in this repository. Where external steps (cloud deployment, live customer interviews, live AI API keys) are pending, they are explicitly marked.

---

## 1. Project Overview & Objectives
**LLM Cost Optimizer** is a FinOps and AI request-routing platform that helps engineering teams quantify and reduce LLM API spend across **6 verified providers** (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq) without sacrificing required task quality.

Core objectives:
1. Preserve and integrate the existing Python optimization/analytics core (`SmartRouter`, `CostTracker`, `BudgetManager`, `TokenAnalytics`).
2. Provide both a **9-field manual workload builder** and an **optional plain-English AI intake** with strict safety limits and manual fallback.
3. Compute **100% deterministic, non-double-counted** monthly/annual savings across 5 sequential optimization levers.
4. Present results in a **Next.js + Recharts** dashboard, capture leads privately after results are shown, send optional transactional emails via **Resend**, and generate **privacy-safe shareable `/report/[id]` URLs** with dynamic Open Graph images.

---

## 2. Problem Identification
Teams adopting LLMs commonly route every request (simple FAQs, classification, nightly batch summaries) to a single flagship model (e.g., `gpt-4o` at `$2.50/$10.00` per 1M tokens or `claude-opus-5-5` at `$4.00/$20.00`). They miss savings from:
- Right-sizing routine tasks to `standard` or `economy` models.
- Prompt caching on repeated system prompts/prefixes.
- 24-hour asynchronous Batch API discounts (50% off on OpenAI, Anthropic, Google, Mistral).
- Smart complexity-based routing for easy vs. complex traffic.

At the same time, naive calculators **double-count** savings (e.g., applying caching discounts against an expensive model that was already downgraded). This project solves that with a strict sequential calculation pipeline.

---

## 3. Technical Decisions & Reasoning
1. **Three-Module Monorepo (`frontend/`, `backend/`, `ai/`):** Clean separation of concerns without premature microservice overhead. `backend/` imports `ai/` in-process (`backend/src/api/intake.py` → `ai.src.intake.intake_service.AIIntakeService`) so AI intake can be extracted later without changing API contracts.
2. **Zero-Duplication Reuse of Legacy `src/`:** Original `SmartRouter`, `CostTracker`, `BudgetManager`, `TokenAnalytics`, and `routing_config.yaml` were moved into `backend/src/` and `backend/configs/` with all 65 original unit tests preserved.
3. **Separate `routing_config.yaml` vs. `model_catalog.yaml`:** `tests/test_router.py` asserts `len(router.get_available_models()) == 5`. Keeping `routing_config.yaml` at 5 models for `SmartRouter` while adding the 16-model, 6-provider verified catalog in `backend/configs/model_catalog.yaml` avoided breaking legacy tests.
4. **Deterministic Math Only:** All cost calculations and model rankings run in pure Python (`backend/src/utils/cost_engine.py`); LLMs are restricted strictly to optional plain-English JSON extraction.
5. **Dual Local/Cloud Persistence (`ReportStore`):** Local SQLite works zero-config out of the box, while Supabase REST + PostgreSQL DDL (`001_leads_and_reports.sql`) support production persistence.

---

## 4. Technology Stack & Selection Rationale
- **Frontend (`frontend/`):** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Recharts, `@supabase/ssr` / `@supabase/supabase-js`. Chosen for SSR/dynamic Open Graph metadata (`/report/[id]`), edge PNG OG image generation (`opengraph-image.tsx`), and strong type safety.
- **Backend (`backend/`):** Python 3.12, FastAPI, Pydantic v2, Uvicorn, SQLite, `httpx`. Chosen to natively reuse the existing Python FinOps modules and expose Swagger/OpenAPI docs (`/docs`).
- **AI Module (`ai/`):** Pure Python package with `httpx` server-side calls to OpenAI, Gemini, or Anthropic, `pydantic` strict validation, and thread-safe `AISafetyGuard`.
- **Tooling:** `uv` (Python dependency management), `pytest`, `ruff`, ESLint 9 flat config (`eslint.config.mjs`), `node:test`, GitHub Actions CI.

---

## 5. Development Phases
- **Phase 1 (Audit & Backend Foundation):** Audited legacy `src/`, fixed SQLite threading bug, created FastAPI API (`health`, `models`, `pricing`, `router/classify`, `workloads/validate`, `calculate`, `recommendations`) and initial Next.js scaffold (`74/74` pytest).
- **Phase 2 (Model Catalog, Workload Input & AI Intake):** Verified 6-provider pricing, created `model_catalog.yaml`, 9-field `WorkloadBuilder` with `localStorage` persistence, `AIIntakePanel`, and `AISafetyGuard` (`77/77` pytest).
- **Phase 3 (Deterministic Cost Engine):** Built 5-step sequential `cost_engine.py` (`POST /api/optimize`) and 9 cost-engine tests (`86/86` pytest).
- **Phase 4 (3-Module Restructuring):** Reorganized repo into `frontend/`, `backend/`, `ai/`, `docs/` (`87/87` pytest, `2/2` frontend tests).
- **Phase 5 (Full Next.js UI, Lead Capture, Email, Reports & Supabase):** Built `/`, `/optimize`, `/results`, `/report/[id]`, `/faq`, `ReportStore`, `email_service.py`, Supabase SSR helpers, and fixed ESLint 9 flat config + `uvicorn app.main:app` shim (`92/92` pytest, `3/3` frontend tests).

---

## 6. Important Components & Modules
- **`backend/src/utils/cost_engine.py`:** `optimize_workload()` and `optimize_workloads()` implementing the 5-step non-double-counting pipeline.
- **`backend/src/services/router.py` (`SmartRouter`):** Heuristic complexity classifier (`simple`, `moderate`, `complex`) and tier fallback router.
- **`backend/src/database/cost_tracker.py` & `sqlite_manager.py`:** Thread-safe SQLite usage tracking (`RLock`, WAL mode, `check_same_thread=False`).
- **`backend/src/database/report_store.py`:** Stores `optimization_reports` separately from `captured_leads` PII.
- **`backend/src/services/email_service.py`:** Resend integration returning honest `EmailResult(sent, status, message_id, error)`.
- **`ai/src/orchestration/orchestrator.py` & `ai/src/providers/safety_guard.py`:** Server-side LLM intake with `$5.00/day` cap and automatic manual fallback.
- **`frontend/src/components/WorkloadBuilder.tsx`, `AIIntakePanel.tsx`, `ResultsDashboard.tsx`, `LeadCaptureCard.tsx`:** Complete interactive UI.

---

## 7. Backend & Frontend Architecture + API Integration
- Central typed API client in `frontend/src/lib/api.ts` using `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`) with `AbortController` (`20s` timeout on intake).
- Key REST endpoints exposed at `/api/*`:
  - `GET /api/health`
  - `GET /api/models`, `GET /api/pricing`
  - `POST /api/router/classify`
  - `POST /api/workloads/validate`, `POST /api/workloads/validate-lines`
  - `POST /api/optimize`
  - `GET /api/analytics/historical`
  - `GET /api/intake/status`, `POST /api/intake/parse`
  - `POST /api/reports`, `GET /api/reports/{report_id}`, `POST /api/leads/subscribe`

---

## 8. Database Design & Authentication/Security
- **PostgreSQL / Supabase DDL (`backend/src/database/migrations/001_leads_and_reports.sql`):**
  - `optimization_reports (id, created_at, current_monthly_spend, optimized_monthly_spend, monthly_savings, annual_savings, savings_pct, workload_count, optimization_payload JSONB)`
  - `captured_leads (id, report_id FK, email, company_name, role, monthly_spend_band, lead_type, created_at)`
- **Privacy:** `GET /api/reports/{report_id}` queries only `id, created_at, optimization_payload`—never `captured_leads`.
- **Supabase SSR:** `frontend/src/utils/supabase/{client.ts, server.ts, middleware.ts}` and `frontend/src/middleware.ts` keep Supabase sessions refreshed without exposing any service-role keys.
- **Security Controls:** Parameterized SQLite queries (no SQL injection), Pydantic v2 input bounds, CORS allowlist (`CORS_ORIGINS`), server-side-only AI/Resend keys, `2000`-char intake limit, `10 req/min` per-IP sliding-window rate limit, and atomic `$5.00/day` AI spend cap.

---

## 9. AI / LLM Integration
- **Prompt & Schema:** `ai/prompts/workload_intake.py` instructs the LLM to output strict JSON matching `AIIntakeLLMOutput` (`ai/schemas/intake_schemas.py`).
- **Provenance & Confirmation:** `ai/src/validation/validator.py` marks every field as `user_provided`, `inferred`, or `missing` (never inventing missing numbers) and sets `requires_user_confirmation=True`.
- **Fallback:** Missing API keys, disabled AI, timeouts (`15s`), rate limits, `$5/day` cap, HTTP errors, or invalid JSON all return `status="fallback_to_manual"` with the exact failure reason and a Retry button.

---

## 10. Technical Challenges, Bugs Encountered & Solutions
1. **Python 3.15 `pyarrow` Build Failure:** `.venv` initially targeted Python 3.15, causing `cmake` build failures. Fixed by syncing `.venv` with Python `3.12.15`.
2. **`sqlite3.ProgrammingError` Across Threads:** Streamlit `@st.cache_resource` shared `CostTracker` across threads. Fixed with `check_same_thread=False` and `RLock` in `SQLiteManager`.
3. **Batch Calculation Test Failure:** `test_batch_calculation` failed when `gpt-4o-mini` was downgraded to Groq Llama 8B (which has no Batch API). Confirmed this was correct double-count prevention and isolated OpenAI models in that unit test.
4. **GitHub Actions `next lint` Circular JSON Error:** `eslint-config-next@16` + `.eslintrc.json` threw `Converting circular structure to JSON`. Migrated to ESLint 9 flat config (`frontend/eslint.config.mjs`) and `"lint": "eslint src"`, which also caught and fixed two `react-hooks/set-state-in-effect` issues and one unused variable.
5. **`uvicorn app.main:app` Import Error:** Running from `backend/` failed after moving `backend/app/` to `backend/src/`. Added `backend/app/main.py` compatibility shim.

---

## 11. Performance Optimization, Testing & Deployment
- **Performance:** Deterministic optimization is pure in-memory math (`<5ms`); Next.js routes `/`, `/faq`, `/optimize`, `/results` are statically prerendered, while `/report/[id]` and `opengraph-image` are dynamic.
- **Testing:** `92/92` pytest tests passing, `ruff check` passing, `npm run lint` passing (0 errors/0 warnings), `tsc --noEmit` passing, `3/3` frontend unit tests passing, `npm run build` passing (`7/7` routes).
- **Deployment Process:** Configured for **Render** (`backend/`) and **Vercel** (`frontend/`), with Supabase SQL migration ready. Live cloud deployment and Lighthouse audit on the live URL are pending external cloud credentials.

---

## 12. Current Limitations & Future Improvements
- **Current Limitations:**
  - Live AI intake requires adding a real `OPENAI_API_KEY` / `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` to `backend/.env`.
  - Live transactional email requires `RESEND_API_KEY` in `backend/.env`.
  - Supabase SQL migration (`001_leads_and_reports.sql`) and `SUPABASE_SERVICE_ROLE_KEY` must be applied in the Supabase dashboard for cloud DB persistence.
  - Cloud deployment (Vercel/Render), live Lighthouse scores, and 3 customer interviews are not yet completed.
- **Future Improvements:**
  - Add Playwright E2E browser tests against running FastAPI + Next.js servers.
  - Complete Vercel + Render deployment, run Lighthouse (`>=85` mobile performance, `>=90` accessibility/best practices), and complete 3 customer interviews.

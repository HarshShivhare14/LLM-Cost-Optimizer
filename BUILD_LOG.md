# Build Log (`BUILD_LOG.md`)

> Honest engineering log of actual work performed across this repository. No dates or hours are fabricated.

## Entry 1 — 2026-12-18 (Environment Setup & Initial Dashboard Run)
- **Hours Worked:** ~1.5h
- **Shipped:** Switched `.venv` from Python 3.15 to Python 3.12 (`uv sync --python 3.12 --extra dev`), verified `65/65` baseline `pytest` tests, and launched the legacy Streamlit dashboard.
- **Learned:** Python 3.15 lacked prebuilt `pyarrow` wheels on Windows; matching `pyproject.toml` (`>=3.12`) resolved it immediately.
- **Stuck On:** `uv sync` failing on `cmake` during `pyarrow` source build under Python 3.15.
- **Next:** Inspect SQLite thread-safety and begin backend architecture audit.

## Entry 2 — 2026-12-19 (SQLite Thread-Safety Fix & Prompt 1 Backend Foundation)
- **Hours Worked:** ~2.5h
- **Shipped:** Fixed `sqlite3.ProgrammingError` in `CostTracker` (`check_same_thread=False`), created `PROJECT_AUDIT.md`, `FEATURE_GAP_ANALYSIS.md`, `TARGET_ARCHITECTURE.md`, and built the initial FastAPI backend + Next.js scaffold (`74/74` tests passing).
- **Learned:** Streamlit `@st.cache_resource` reuses `CostTracker` across worker threads, requiring `check_same_thread=False` and an `RLock` in `SQLiteManager`.
- **Stuck On:** `ruff` `B008` warnings on `Depends()` defaults; resolved using `Annotated[..., Depends(...)]`.
- **Next:** Verify 6-provider pricing and build Prompt 2 catalog + AI intake.

## Entry 3 — 2026-12-19 (Prompt 2: 6-Provider Catalog, Manual Workload Input & AI Safety)
- **Hours Worked:** ~3.0h
- **Shipped:** Verified pricing across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq; created `model_catalog.yaml`, `MODEL_TIERS.md`, `PRICING_SOURCES.md`, `PROMPTS.md`, `AISafetyGuard` (`$5/day` cap, rate limit, timeout), and `localStorage`-persisted workload forms (`77/77` tests passing, `next build` green).
- **Learned:** Keeping `configs/routing_config.yaml` (5 models) separate from `model_catalog.yaml` (16 models) preserved all `65/65` legacy unit tests without regressions.
- **Stuck On:** Balancing strict Pydantic validation with nullable missing AI fields; solved via `FieldProvenance` (`user_provided`, `inferred`, `missing`).
- **Next:** Implement deterministic 5-step optimization engine.

## Entry 4 — 2026-12-19 (Prompt 3: Deterministic 5-Step Cost Engine)
- **Hours Worked:** ~2.5h
- **Shipped:** Built `cost_engine.py` (`Model Downgrade -> Prompt Caching -> Batching -> Smart Routing -> 20% Committed Capacity`), `POST /api/optimize`, `GET /api/analytics/historical`, and 9 cost-engine tests (`86/86` tests passing).
- **Learned:** Caching and batching must always be evaluated on the *post-downgrade* recommended model—never on the replaced model—to prevent double counting.
- **Stuck On:** `test_batch_calculation` initially failed because the engine downgraded `gpt-4o-mini` to Groq Llama 8B (which has no Batch API); fixed the test to isolate OpenAI batch-capable models.
- **Next:** Reorganize repository into `frontend/`, `backend/`, and `ai/`.

## Entry 5 — 2026-12-19 (3-Module Restructuring: `frontend/`, `backend/`, `ai/`)
- **Hours Worked:** ~2.0h
- **Shipped:** Extracted `ai/` as an independent module, moved legacy `src/`, `configs/`, and `tests/` into `backend/`, organized `docs/`, removed stray root `package-lock.json`, and verified `87/87` pytest tests + `2/2` frontend tests.
- **Learned:** Clean package boundaries let `backend/` import `ai/` in-process now while keeping future microservice extraction trivial.
- **Stuck On:** Updating relative `Path(__file__)` config resolutions after moving `router.py` and `cost_tracker.py` deeper into `backend/src/`.
- **Next:** Build complete Next.js UI, Recharts dashboard, lead capture, Resend email, and `/report/[id]`.

## Entry 6 — 2026-12-19 (Prompt 4 & 5: Full Next.js App, Reports, Email, Security & Docs)
- **Hours Worked:** ~3.5h
- **Shipped:** Built `/`, `/optimize`, `/results` (Recharts), `/report/[id]` (+ dynamic PNG OG image), `/faq`, SQLite/Supabase `ReportStore`, Resend `email_service.py`, ESLint setup, and all 13 root docs + `FINAL_ASSIGNMENT_AUDIT.md` (`91/91` pytest, `3/3` frontend tests, `next build` green).
- **Learned:** Strict separation between `optimization_reports` and `captured_leads` guarantees public report URLs never leak PII.
- **Stuck On:** Cloud deployment (Vercel/Render) and live-URL Lighthouse are blocked locally without cloud CLI tokens.
- **Next:** Deploy `backend/` to Render and `frontend/` to Vercel, then run Lighthouse on the live URL.

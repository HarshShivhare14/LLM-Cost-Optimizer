# Development Log (`DEVLOG.md`)

> **Transparency Note:** The entries below combine observed session milestones with a reconstructed summary of the pre-existing repository baseline (`SmartRouter`, `CostTracker`, `BudgetManager`, `TokenAnalytics`, and 65 unit tests). No commit hashes, timestamps, or metrics have been fabricated.

---

## Reconstructed Baseline (Pre-Existing Repository)
- **Scope:** Original Python library (`src/router.py`, `src/cost_tracker.py`, `src/budget_manager.py`, `src/analytics.py`, `src/models.py`), `configs/routing_config.yaml` (5 models), Streamlit dashboard (`src/app.py`), and 65 unit tests (`tests/`).
- **Status Observed at Audit:** All 65 unit tests passed once `.venv` was aligned to Python 3.12 (`pyproject.toml` requires `>=3.12`).

---

## Observed Development Milestones

### Milestone 1 — Environment Recovery & Streamlit Thread-Safety Fix
- Recreated `.venv` on Python `3.12.15` (`uv sync --python 3.12 --extra dev`) because Python 3.15 lacked prebuilt `pyarrow` wheels on Windows.
- Fixed `sqlite3.ProgrammingError` in `CostTracker` (`check_same_thread=False`) when cached across Streamlit worker threads.

### Milestone 2 — Project Audit & FastAPI Backend Foundation
- Produced `docs/architecture/PROJECT_AUDIT.md`, `docs/assignment/FEATURE_GAP_ANALYSIS.md`, and `docs/architecture/TARGET_ARCHITECTURE.md`.
- Built FastAPI REST API (`backend/`) wrapping existing `SmartRouter`, `CostTracker`, `BudgetManager`, and `TokenAnalytics` without duplicating core logic, plus thread-safe `SQLiteManager` (`RLock` + WAL mode).

### Milestone 3 — 6-Provider Model Catalog, Workload Input & AI Safety
- Verified pricing across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq) into `backend/configs/model_catalog.yaml` (16 models).
- Built 9-field manual workload builder (`WorkloadBuilder.tsx`) with `localStorage` persistence and plain-English AI intake (`AIIntakePanel.tsx`) with strict Pydantic validation, provenance badges (`user_provided`, `inferred`, `missing`), 2,000-char limit, per-IP rate limiting, 15s timeout, and `$5.00/day` spend cap.

### Milestone 4 — Deterministic 5-Step Cost Engine
- Implemented `backend/src/utils/cost_engine.py` (`POST /api/optimize`) executing Model Downgrade → Prompt Caching → Batching → Smart Routing → 20% Committed Capacity sequentially to prevent double-counting.
- Verified with 9 dedicated tests in `backend/tests/test_cost_engine.py`, including `test_double_count_prevention_invariant`.

### Milestone 5 — 3-Module Restructuring (`frontend/`, `backend/`, `ai/`)
- Separated the repository into `frontend/`, `backend/`, and `ai/` packages, updated imports and `.github/workflows/ci.yml`, and added `backend/app/main.py` compatibility shim for `uvicorn app.main:app`.

### Milestone 6 — Full Next.js UI, Lead Capture, Reports, Email, Supabase & Round 1 Audit
- Implemented `/`, `/optimize`, `/results` (Recharts), `/report/[id]` (+ dynamic PNG OG image), and `/faq`.
- Added `ReportStore` (SQLite + Supabase REST + `001_leads_and_reports.sql`), Resend transactional email (`email_service.py`), Supabase SSR helpers (`frontend/src/utils/supabase/`), and ESLint 9 flat config (`eslint.config.mjs`).

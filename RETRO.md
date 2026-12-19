# Engineering Retrospective (`RETRO.md`)

## 1. What was the hardest technical problem and how did you solve it?
Preventing double-counting across five interacting optimization levers (model downgrade, prompt caching, batch processing, smart routing, and committed capacity). Solving this required enforcing a strict sequential pipeline in `backend/src/utils/cost_engine.py` where each step operates only on the remaining post-step spend of the *already-selected* model, verified by `test_double_count_prevention_invariant`.

## 2. What real bugs did you encounter during development?
- **SQLite Cross-Thread Error:** Under Streamlit's `@st.cache_resource`, `CostTracker` raised `sqlite3.ProgrammingError` across worker threads. Fixed with `check_same_thread=False` and `threading.RLock()` in `SQLiteManager` and `ReportStore`.
- **Python 3.15 Wheel Build Failure:** `uv sync` initially failed compiling `pyarrow` on Python 3.15; resolved by pinning `.venv` to Python 3.12.
- **Batch Test Downgrade Interaction:** `test_batch_calculation` failed when `gpt-4o-mini` was downgraded to Groq `llama-3.1-8b-instant` (which has no batch discount), proving the engine correctly refused to manufacture unsupported batch savings.

## 3. What trade-offs did you make?
- **In-Process `ai/` Module vs. Separate Microservice:** Imported `ai/` directly inside FastAPI to avoid network hops and deployment complexity while keeping strict folder boundaries for future extraction.
- **SQLite Local Fallback + Supabase REST:** Used SQLite locally with a matching PostgreSQL migration (`001_leads_and_reports.sql`) and optional Supabase REST persistence so all features run offline without external DB credentials.
- **Heuristic Smart-Routing Split:** Used documented per-task easy-traffic percentages labeled `[Estimated]` rather than pretending to know a user's exact prompt distribution.

## 4. What would you improve with more time?
- Run live Vercel + Render deployments, execute Lighthouse audits on the live URL, and conduct the 3 pending customer discovery interviews.
- Add end-to-end Playwright browser tests against a running FastAPI + Next.js pair.

## 5. What did you learn about AI FinOps?
Most LLM savings come from right-sizing routine traffic to economy/standard models and leveraging provider-specific caching/batching—yet those levers interact non-linearly, so transparent assumptions and zero-double-counting math matter more than flashy percentages.

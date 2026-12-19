# System Architecture (`ARCHITECTURE.md`)

## 1. System Diagram

```text
+-------------------+       HTTPS / JSON        +-------------------------------+
|   Next.js App     | ------------------------> |   FastAPI Backend (backend/)  |
|   (frontend/)     |                           |   - /api/models, /api/pricing |
|   - / (Landing)   |                           |   - /api/optimize (5-step math) |
|   - /optimize     |                           |   - /api/reports (public/PII) |
|   - /results      |                           |   - /api/intake/parse         |
|   - /report/[id]  |                           +---------------+---------------+
|   - /faq          |                                           |
+-------------------+                                           | Python Package
                                                                v
                     +--------------------+     +-------------------------------+
                     | SQLite / Supabase  | <-- |   AI Module (ai/)             |
                     | - optimization_    |     |   - AISafetyGuard ($5/day cap)|
                     |   reports (public) |     |   - OpenAI/Gemini/Anthropic   |
                     | - captured_leads   |     |   - Strict Pydantic Validator |
                     |   (private PII)    |     +-------------------------------+
                     +--------------------+
```

## 2. Full Data Flow
1. **Workload Intake (`/optimize`):** Users either enter 9-field workloads manually (`WorkloadBuilder` persisted in `localStorage`) or submit plain English to `POST /api/intake/parse`. The `ai/` module validates input length (`<= 2000` chars), per-IP rate limit (`10/min`), and the `$5.00/day` spend cap, calls the server-side LLM, and returns structured JSON with `user_provided` / `inferred` / `missing` provenance. Users must confirm before calculating.
2. **Deterministic Optimization (`POST /api/optimize`):** `backend/src/utils/cost_engine.py` executes 5 sequential steps without double-counting: (1) quality-compatible model downgrade, (2) prompt caching on the selected model, (3) batch pricing on remaining post-cache spend, (4) estimated smart routing on remaining non-batched traffic, and (5) Meterline's assumed 20% committed capacity discount.
3. **Results & Lead Capture (`/results`):** Renders Recharts lever breakdown, per-workload alternatives, and post-results lead capture (`POST /api/reports`), storing `optimization_reports` separately from `captured_leads` and sending an optional Resend email.
4. **Public Shareable Report (`/report/[id]`):** Fetches `GET /api/reports/{id}` (zero PII), renders dynamic Open Graph metadata and PNG OG image (`opengraph-image.tsx`).

## 3. Technology Choices
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Recharts.
- **Backend:** Python 3.12, FastAPI, Pydantic v2, SQLite (with `RLock` + `check_same_thread=False` + WAL) and Supabase/PostgreSQL (`001_leads_and_reports.sql`).
- **AI Module:** Independent `ai/` Python package with `httpx` server-side provider calls.

## 4. Cost & Latency Controls
- **No LLM in the Calculation Path:** `POST /api/optimize` is pure deterministic Python (`< 5ms` typical latency, `$0` LLM cost).
- **AI Spend Guardrails:** Hard `$5.00/day` atomic spend reservation, `15s` timeout, `10 req/min` per-IP sliding window, `2000`-char cap, and instant manual fallback.

## 5. Scaling to 10,000 Reports / Day
- **Stateless API Tier:** `POST /api/optimize` is stateless and CPU-light; 2–4 Uvicorn/FastAPI workers behind a load balancer handle 10k reports/day (~0.12 req/sec average) easily.
- **Database:** Switch `ReportStore` from local SQLite to managed PostgreSQL/Supabase with connection pooling (`pgbouncer`) and indexed `id` / `email` lookups (`001_leads_and_reports.sql`).
- **Caching & CDN:** Public `/report/[id]` responses are immutable snapshots and can be cached at the CDN/edge (`Cache-Control: public, max-age=3600`).

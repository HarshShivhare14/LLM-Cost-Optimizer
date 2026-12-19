# Product & Growth Metrics (`METRICS.md`)

## North Star Metric
**Qualified Monthly Savings Uncovered (`$ USD/mo` across saved reports with `>= $1,000/mo` projected savings)**  
This captures both calculator adoption and real commercial value for Meterline's target ICP.

## Three Input Metrics
1. **Workload Completion Rate:** `%` of visitors landing on `/optimize` who successfully submit `POST /api/optimize` and view `/results` (Target: `>= 45%`).
2. **Report Save & Share Rate:** `%` of `/results` viewers who generate a shareable `/report/[id]` link via `POST /api/reports` (Target: `>= 25%`).
3. **AI Intake Fallback-Free Extraction Rate:** `%` of `POST /api/intake/parse` calls that return `status="extracted"` and are confirmed by the user without validation errors (Target: `>= 80%` when an LLM key is active).

## Instrumentation
- **Backend API Logging:** `backend/src/core/logging.py` logs every endpoint call (`METHOD /path -> status (latency ms)`).
- **Database Events:** `optimization_reports` and `captured_leads` tables in PostgreSQL/Supabase (`001_leads_and_reports.sql`) track report volume, savings distribution, spend bands, and price-drop alert signups.
- **AI Safety Ledger:** `ai/src/providers/safety_guard.py` tracks daily intake spend against the \$5.00/day cap.

## Conditions for Changing Direction
- If **Workload Completion Rate < 25%** after 200+ visits: simplify the 9-field manual form into a 3-field quick estimator with optional advanced toggles.
- If **AI Intake Fallback Rate > 40%** due to schema mismatches: tighten few-shot examples in `ai/prompts/workload_intake.py`.
- If **> 70% of saved reports** show `< $50/mo` savings: pivot positioning from "cost reduction" to "multi-provider price-drop monitoring and failover."

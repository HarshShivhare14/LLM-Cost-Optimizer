# Plain-English AI Intake — Prompts, Schemas, Validation & Fallback

## 1. System Prompt

```text
You are an AI workload extraction assistant for an LLM Cost Optimizer.
Extract structured workload lines from the user's plain-English description.

Return ONLY valid JSON matching this exact schema:
{
  "workloads": [
    {
      "workload_name": string | null,
      "provider": "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq" | null,
      "model_id": string | null,
      "monthly_requests": integer | null,
      "avg_input_tokens": integer | null,
      "avg_output_tokens": integer | null,
      "task_type": "chat" | "classification" | "summarization" | "code_generation" | "rag_qa" | "agentic" | null,
      "quality_requirement": "must_stay_frontier" | "good_enough" | "cheapest_that_works" | null,
      "repeated_prefix_pct": number (0-100) | null,
      "batch_eligible_pct": number (0-100) | null,
      "field_provenance": {
        "<field_name>": "user_provided" | "inferred" | "missing"
      },
      "notes": string | null
    }
  ]
}

Rules:
1. NEVER invent or guess numbers the user did not state or clearly imply. Use null and mark "missing".
2. If a value is inferred from qualitative phrasing (e.g., "GPT-4-class" -> provider="openai", model_id="gpt-4o"; "long system prompts" -> repeated_prefix_pct=60; "nightly" -> batch_eligible_pct=100), mark its provenance as "inferred".
3. If a value is explicitly stated by the user (e.g., "40,000 support chats monthly"), mark its provenance as "user_provided".
4. Do not output markdown fences or explanatory prose outside JSON.
```

---

## 2. Strict Pydantic Validation Rules

Defined in `backend/app/schemas/api_schemas.py`:
- `task_type` must be one of: `chat`, `classification`, `summarization`, `code_generation`, `rag_qa`, `agentic`.
- `quality_requirement` must be one of: `must_stay_frontier`, `good_enough`, `cheapest_that_works`.
- `monthly_requests`, `avg_input_tokens`, `avg_output_tokens` must be `> 0` when present (otherwise `null` + `"missing"`).
- `repeated_prefix_pct` and `batch_eligible_pct` must be `0.0 <= x <= 100.0` when present.
- Missing required fields are never silently filled; the UI highlights `"inferred"` vs `"user_provided"` vs `"missing"` and requires explicit user confirmation before cost calculation.

---

## 3. Fallback & Safety Logic

1. **AI Disabled (`AI_INTAKE_ENABLED=false`) or Missing Server API Key:** Immediately returns `status: "fallback_to_manual"` with a clear message.
2. **Input Limit:** Descriptions `> 2000` characters are rejected by `AISafetyGuard`.
3. **Per-IP Rate Limit:** Sliding-window `10` requests/minute per client IP.
4. **Hard Daily Spend Cap:** `$5.00/day` (`AI_DAILY_SPEND_CAP_USD=5.0`), enforced atomically under a thread lock before each LLM call.
5. **Timeout / HTTP Error / Invalid JSON / Pydantic Validation Error:** Caught cleanly in `AIIntakeService` and converted to `status: "fallback_to_manual"` so the user can enter workloads manually without losing progress.

# AI Module (`ai/`)

Independent AI services module for **plain-English workload intake**.

## Responsibilities
- System prompt management (`ai/prompts/`)
- Strict Pydantic JSON validation & provenance tracking (`ai/schemas/`, `ai/src/validation/`)
- Server-side LLM provider calls for OpenAI, Gemini, and Anthropic (`ai/src/providers/`)
- Input length limits, per-IP rate limiting, request timeouts, and hard daily `$5.00` spend cap (`ai/src/providers/safety_guard.py`)
- Clean orchestration & manual fallback (`ai/src/orchestration/`, `ai/src/intake/`)

## Integration
Imported directly by `backend/` as a Python package (`from ai.src.intake.intake_service import AIIntakeService`) with zero cost-calculation logic inside `ai/`.

# Model Quality Tiers & Task Classification

**Last Verified:** 2026-12-19  
**Catalog Source:** `backend/app/config/model_catalog.yaml`

---

## 1. Tier Definitions (Aligned with User Quality Requirements)

| Quality Tier | User Quality Requirement | Description |
| :--- | :--- | :--- |
| **`premium`** | `Must stay frontier` | Flagship reasoning, complex code generation, and multi-step agentic workflows. |
| **`standard`** | `Good enough is fine` | Strong mid-tier performance for everyday chat, RAG, and structured extraction. |
| **`economy`** | `Cheapest that works` | High-throughput, low-latency, lowest-cost models for classification, short Q&A, and simple summaries. |

---

## 2. Per-Task Quality Classification Matrix

| Model ID | Provider | Chat | Classification / Extraction | Summarization | Code Generation | RAG / Q&A | Agentic / Multi-step |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `gpt-4o` | OpenAI | `premium` | `premium` | `premium` | `premium` | `premium` | `premium` |
| `o3-mini` | OpenAI | `standard` | `standard` | `standard` | `premium` | `standard` | `standard` |
| `gpt-4o-mini` | OpenAI | `economy` | `economy` | `economy` | `economy` | `economy` | `economy` |
| `claude-opus-5-5` | Anthropic | `premium` | `premium` | `premium` | `premium` | `premium` | `premium` |
| `claude-sonnet-5-5` | Anthropic | `standard` | `standard` | `standard` | `premium` | `standard` | `premium` |
| `claude-haiku-5-5` | Anthropic | `economy` | `economy` | `economy` | `economy` | `economy` | `economy` |
| `gemini-2.5-pro` | Google | `premium` | `premium` | `premium` | `premium` | `premium` | `premium` |
| `gemini-2.0-flash` | Google | `standard` | `standard` | `standard` | `standard` | `standard` | `standard` |
| `gemini-2.0-flash-lite` | Google | `economy` | `economy` | `economy` | `economy` | `economy` | `economy` |
| `mistral-large-4` | Mistral | `premium` | `premium` | `premium` | `premium` | `premium` | `premium` |
| `mistral-small-4` | Mistral | `standard` | `standard` | `standard` | `standard` | `standard` | `economy` |
| `ministral-3-3b` | Mistral | `economy` | `economy` | `economy` | `economy` | `economy` | `economy` |
| `deepseek-v4-pro` | DeepSeek | `premium` | `premium` | `premium` | `premium` | `premium` | `premium` |
| `deepseek-flash` | DeepSeek | `economy` | `economy` | `economy` | `standard` | `economy` | `economy` |
| `llama-3.3-70b-versatile` | Groq | `standard` | `standard` | `standard` | `standard` | `standard` | `economy` |
| `llama-3.1-8b-instant` | Groq | `economy` | `economy` | `economy` | `economy` | `economy` | `economy` |

---

## 3. Provider Documentation References
- **OpenAI:** Model capabilities & reasoning tiers (`gpt-4o`, `o3-mini`, `gpt-4o-mini`) — https://openai.com/api/pricing/
- **Anthropic:** Claude 5.5 family tiers (Opus flagship, Sonnet balanced/agentic, Haiku speed/cost) — https://www.anthropic.com/pricing
- **Google Gemini:** Gemini API model tiers & lifecycle notes — https://ai.google.dev/gemini-api/docs/pricing
- **Mistral:** Mistral Large, Mistral Small, and Ministral 3 edge tiers — https://mistral.ai/pricing
- **DeepSeek:** DeepSeek V4 Pro & DeepSeek Flash (V4.1) thinking/non-thinking modes — https://api-docs.deepseek.com/quick_start/pricing
- **Groq:** Hosted Meta Llama 3.3 70B & Llama 3.1 8B open-weight models — https://groq.com/pricing/

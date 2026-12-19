# Official Model Pricing Sources

**Last Verified Date:** `2026-12-19`  
All prices are in **USD per 1,000,000 (1M) tokens** and verified against official provider pricing documentation.

| Provider | Model ID | Input ($/1M) | Output ($/1M) | Cached Input ($/1M) | Batch Input ($/1M) | Batch Output ($/1M) | Context Window | Official Source URL |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| OpenAI | `gpt-4o` | 2.50 | 10.00 | 1.25 | 1.25 | 5.00 | 128,000 | https://openai.com/api/pricing/ |
| OpenAI | `o3-mini` | 1.10 | 4.40 | 0.55 | 0.55 | 2.20 | 200,000 | https://openai.com/api/pricing/ |
| OpenAI | `gpt-4o-mini` | 0.15 | 0.60 | 0.075 | 0.075 | 0.30 | 128,000 | https://openai.com/api/pricing/ |
| Anthropic | `claude-opus-5-5` | 4.00 | 20.00 | 0.20 | 2.00 | 10.00 | 1,000,000 | https://www.anthropic.com/pricing |
| Anthropic | `claude-sonnet-5-5` | 2.00 | 10.00 | 0.10 | 1.00 | 5.00 | 1,000,000 | https://www.anthropic.com/pricing |
| Anthropic | `claude-haiku-5-5` | 0.10 | 0.50 | 0.01 | 0.05 | 0.25 | 1,000,000 | https://www.anthropic.com/pricing |
| Google | `gemini-2.5-pro` | 1.25 | 10.00 | 0.0625 | 0.625 | 5.00 | 1,000,000 | https://ai.google.dev/gemini-api/docs/pricing |
| Google | `gemini-2.0-flash` | 1.00 | 4.00 | 0.05 | 0.50 | 2.00 | 1,000,000 | https://ai.google.dev/gemini-api/docs/pricing |
| Google | `gemini-2.0-flash-lite` | 0.10 | 0.40 | 0.005 | 0.05 | 0.20 | 1,000,000 | https://ai.google.dev/gemini-api/docs/pricing |
| Mistral | `mistral-large-4` | 0.70 | 2.10 | 0.07 | 0.35 | 1.05 | 128,000 | https://mistral.ai/pricing |
| Mistral | `mistral-small-4` | 0.15 | 0.60 | N/A | 0.075 | 0.30 | 128,000 | https://mistral.ai/pricing |
| Mistral | `ministral-3-3b` | 0.10 | 0.10 | N/A | 0.05 | 0.05 | 128,000 | https://mistral.ai/pricing |
| DeepSeek | `deepseek-v4-pro` | 0.66 | 1.98 | 0.022 | N/A | N/A | 128,000 | https://api-docs.deepseek.com/quick_start/pricing |
| DeepSeek | `deepseek-flash` | 0.15 | 0.60 | 0.003 | N/A | N/A | 128,000 | https://api-docs.deepseek.com/quick_start/pricing |
| Groq | `llama-3.3-70b-versatile` | 0.59 | 0.79 | N/A | N/A | N/A | 128,000 | https://groq.com/pricing/ |
| Groq | `llama-3.1-8b-instant` | 0.05 | 0.08 | N/A | N/A | N/A | 128,000 | https://groq.com/pricing/ |

## Notes on Provider Pricing Nuances
1. **OpenAI & Anthropic Batch API:** Both offer a 50% discount on input and output tokens for asynchronous 24-hour batch jobs.
2. **Anthropic Prompt Caching:** Cache reads are 0.05x base input for Opus/Sonnet and 0.10x for Haiku. Haiku 5.5 rate shown is for prompts `<= 100K` tokens.
3. **Google Gemini:** `gemini-2.0-flash` and `gemini-2.0-flash-lite` are retained from the legacy `routing_config.yaml` and marked as legacy/deprecated in Google's docs; Batch API provides a 50% discount and Context Caching provides up to a 95% read discount.
4. **DeepSeek:** Off-peak rates are shown above (50% of peak rates; peak hours are 01:00–04:00 and 06:00–10:00 UTC Mon–Fri).
5. **Groq:** Hosted open-weight Llama models have no separate batch or cache pricing tier in standard self-serve pricing.

# Go-To-Market Strategy (`GTM.md`)

## Exact Target Customer
Our primary ICP (Ideal Customer Profile) is **Engineering Leaders, AI Product Leads, and Heads of Platform/FinOps at Series A–C B2B SaaS companies** spending **\$2,000 to \$50,000 per month** on LLM APIs (OpenAI, Anthropic, Google Gemini). These teams typically shipped their first AI features using a single flagship model (`gpt-4o`, `claude-opus`, or `gemini-2.5-pro`) for speed to market, and now face gross-margin pressure as usage scales across customer support, summarization, classification, and RAG workflows.

They do not want to spend weeks building custom token-accounting spreadsheets or running risky unverified model swaps. They need a fast, deterministic audit that quantifies exact savings per optimization lever without double-counting.

## First 100 Users Strategy
1. **Interactive Calculator as a Product-Led Wedge (Users 1–35):** Launch the free LLM Cost Optimizer calculator on Product Hunt, Hacker News ("Show HN"), and AI engineering Discords/Slacks (Latent Space, MLOps Community). Users get full results and a shareable `/report/[id]` link *before* any email gate, building immediate trust and organic sharing inside engineering Slack channels.
2. **Open-Source FinOps Content & Benchmarks (Users 36–70):** Publish teardown posts showing real math on common anti-patterns (e.g., running 200K nightly summarizations on frontier chat models instead of economy + 24h batch APIs, or paying full input rates on 60% repeated system prompts). Link every post directly to a pre-filled calculator scenario.
3. **Outbound "Cost Audit" Snippets (Users 71–100):** Identify SaaS teams hiring for AI/LLM roles or shipping public AI copilots, send a concise 3-line note offering a 2-minute workload audit using our plain-English intake, and share an anonymized sample report URL.

## Meterline-Specific Distribution Channel
**The Shareable `/report/[id]` Engineering-to-Finance Handoff Loop:** Every time an engineer runs the calculator and generates a privacy-safe `/report/[id]` link (with dynamic Open Graph savings previews), they share it internally with their CTO, VP Engineering, or Finance lead to justify model routing or caching sprints. For teams with **>\$1,000/month** in uncovered savings, the report surfaces **Meterline's automated routing and committed-capacity offering**, turning internal budget approvals into a self-qualifying enterprise pipeline for Meterline.

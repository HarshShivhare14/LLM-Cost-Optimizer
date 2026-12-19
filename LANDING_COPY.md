# Landing Page Copy (`LANDING_COPY.md`)

## Hero Section
- **Badge:** `Deterministic AI FinOps · No Fabricated Benchmarks`
- **Hero Headline:** `Stop overpaying for frontier models on routine AI traffic.`
- **Subheadline:** `Model your exact monthly LLM workloads, test quality-safe downgrades, prompt caching, 24-hour batching, and smart routing—backed by transparent, deterministic math.`
- **Primary CTA:** `Calculate Your Savings →` (`/optimize`)
- **Secondary CTA:** `How the Math Works` (`/faq`)

## Social Proof Note
> **[MOCKED / PLACEHOLDER — NOT USED IN PRODUCTION UI]**  
> No fabricated customer logos or fake testimonials are rendered in `frontend/src/app/page.tsx`. If social proof is added post-launch, it must come from verified users:  
> *"Example placeholder: 'Cut our support-bot spend by 64% without touching our complex RAG pipeline.' — [Pending Verified Customer Quote]"*

## Five FAQs (Aligned with `frontend/src/app/faq/page.tsx`)

1. **How are cost calculations performed?**  
   Every calculation is 100% deterministic Python math using verified per-1M token, prompt cache, and Batch API pricing across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq. No LLM is ever used for math or model ranking.

2. **How do you prevent double-counting savings?**  
   Optimizations run in a strict 5-step sequence: (1) Quality-compatible model downgrade, (2) Prompt caching on the selected model, (3) Batch API pricing on remaining post-cache spend, (4) Estimated smart routing on remaining non-batched traffic, and (5) Meterline's assumed 20% committed capacity discount on remaining spend.

3. **What is private vs. public on shareable `/report/[id]` links?**  
   Public report URLs only display workload volumes, selected models, savings, and recommendations. Your email address, company name, role, and spend band are stored separately and never returned by public report APIs.

4. **How does Plain-English AI Intake protect my data and budget?**  
   AI intake runs strictly server-side with a 2,000-character limit, per-IP rate limiting, a 15-second timeout, and a hard \$5.00/day spend cap. If AI is disabled or fails, the UI immediately falls back to manual entry.

5. **What happens if my setup is already cost-efficient?**  
   If projected savings are under \$50/month, we say so honestly instead of manufacturing savings, and offer optional email alerts when providers drop prices on your active models.

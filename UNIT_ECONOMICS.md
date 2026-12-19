# Unit Economics (`UNIT_ECONOMICS.md`)

## Revenue Model & Pricing Assumptions
LLM Cost Optimizer operates as a free, self-serve diagnostic wedge feeding **Meterline's** paid FinOps & Smart Routing platform:
- **Free Diagnostic Tier (\$0/mo):** Unlimited manual workload calculations, shareable `/report/[id]` links, and capped plain-English AI intake (protected by a hard \$5.00/day global AI spend cap).
- **Meterline Growth Plan (\$299/mo):** Automated multi-provider routing gateway, prompt caching proxy, and department budget alerts for teams spending \$2,000–\$15,000/mo on LLMs.
- **Meterline Enterprise / Committed Capacity (\$1,500/mo average ACV = \$18,000/yr):** Custom SLA, SSO, dedicated VPC deployment, and committed-capacity volume discounts for teams spending \$15,000+/mo.

## Customer Acquisition Cost (CAC) Assumptions
- **Organic / Product-Led Inbound (70% of pipeline):** Content teardowns, Product Hunt, and `/report/[id]` viral sharing keep blended content + infra cost low at **~\$180 per qualified lead** and **~\$900 CAC** per paying customer.
- **AI Intake API Cost:** Capped at \$5.00/day (\$150/month max) via `AISafetyGuard`, ensuring diagnostic compute never erodes margins.
- **Hosting & Email Infra:** Vercel + Render + Supabase + Resend base stack costs ~\$75/month at early scale.

## Funnel & Conversion Math
Assuming **5,000 monthly calculator runs**:
- **25% Lead Capture Rate** (email entered to save/receive report) = **1,250 leads/mo**.
- **20% High-Spend Qualification** (uncovered savings > \$1,000/mo) = **250 sales-qualified leads/mo**.
- **8% Paid Conversion** from qualified leads = **20 new paying customers/mo**.
- Blended **ACV** (75% Growth at \$3,588/yr + 25% Enterprise at \$18,000/yr) = **\$7,191/yr** (~\$599/mo MRR per customer).
- **LTV** (assuming 24-month average retention and 85% gross margin) = `599 * 24 * 0.85` = **\$12,220**.
- **LTV : CAC Ratio** = `12,220 / 900` = **13.6x** (payback period < 2 months).

## Path to \$1M ARR
To reach **\$1,000,000 ARR** (\$83,333 MRR):
- **Target Customer Mix:**
  - **100 Growth customers** @ \$299/mo = **\$29,900 MRR** (\$358,800 ARR)
  - **36 Enterprise customers** @ \$1,500/mo = **\$54,000 MRR** (\$648,000 ARR)
  - **Total:** **136 paying customers** generating **\$83,900 MRR (\$1,006,800 ARR)**.
- At 20 net new customers/month (accounting for ~2% monthly churn), \$1M ARR is achievable within **8–10 months** of sustained distribution.

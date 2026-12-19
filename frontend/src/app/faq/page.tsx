export default function FaqPage() {
  const items = [
    {
      q: "How are cost calculations performed?",
      a: "Every calculation is 100% deterministic Python math using verified per-1M token, prompt cache, and Batch API pricing across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq. No LLM is ever used for math or model ranking.",
    },
    {
      q: "How do you prevent double-counting savings?",
      a: "Optimizations run in a strict 5-step sequence: (1) Quality-compatible model downgrade, (2) Prompt caching on the selected model, (3) Batch API pricing on remaining post-cache spend, (4) Estimated smart routing on remaining non-batched traffic, and (5) Meterline's assumed 20% committed capacity discount on remaining spend.",
    },
    {
      q: "What is private vs. public on shareable /report/[id] links?",
      a: "Public report URLs only display workload volumes, selected models, savings, and recommendations. Your email address, company name, role, and spend band are stored separately and never returned by public report APIs.",
    },
    {
      q: "How does Plain-English AI Intake protect my data and budget?",
      a: "AI intake runs strictly server-side with a 2,000-character limit, per-IP rate limiting, a 15-second timeout, and a hard $5.00/day spend cap. If AI is disabled or fails, the UI immediately falls back to manual entry.",
    },
  ];

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-12">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-white">FAQ &amp; Privacy</h1>
        <p className="mt-2 text-sm text-slate-400">
          Transparency into our deterministic cost engine, AI safety controls, and report privacy.
        </p>
      </header>

      <div className="space-y-4">
        {items.map((item) => (
          <section
            key={item.q}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-6"
          >
            <h2 className="text-base font-semibold text-white">{item.q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.a}</p>
          </section>
        ))}
      </div>
    </main>
  );
}

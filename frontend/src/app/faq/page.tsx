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
      a: "AI intake runs strictly server-side with a 2,000-character limit, per-IP rate limiting, a 25-second timeout, and a hard $5.00/day spend cap. If AI is disabled or fails, the UI immediately falls back to manual entry.",
    },
  ];

  return (
    <main className="animate-fade-in-up mx-auto max-w-4xl space-y-6 px-6 py-8">
      <header>
        <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          Transparency &amp; Security
        </span>
        <h1 className="mt-2 bg-gradient-to-r from-indigo-700 via-violet-600 to-teal-600 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
          FAQ &amp; Privacy
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Transparency into our deterministic cost engine, AI safety controls, and report privacy.
        </p>
      </header>

      <div className="space-y-4">
        {items.map((item) => (
          <section
            key={item.q}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
          >
            <h2 className="text-base font-bold text-slate-900">{item.q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
          </section>
        ))}
      </div>
    </main>
  );
}

import Link from "next/link";

const FEATURES = [
  {
    title: "6-Provider Verified Catalog",
    desc: "Official per-1M token, prompt cache, and Batch API rates for OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq.",
  },
  {
    title: "Plain-English AI Intake",
    desc: "Describe your workloads naturally or enter them manually. Every inferred vs. missing field is flagged for your confirmation.",
  },
  {
    title: "Zero Double-Counting Engine",
    desc: "Strict 5-step deterministic pipeline: quality-compatible downgrade → caching → batching → smart routing → committed capacity.",
  },
  {
    title: "Shareable Privacy-First Reports",
    desc: "Generate a clean public /report/[id] link for your team. Email, company, and lead details are never exposed publicly.",
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
      <section className="max-w-3xl">
        <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          Deterministic AI FinOps · No Fabricated Benchmarks
        </span>
        <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Stop overpaying for frontier models on routine AI traffic.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-slate-300">
          Model your exact monthly LLM workloads, test quality-safe downgrades, prompt caching,
          24-hour batching, and smart routing—backed by transparent, deterministic math.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/optimize"
            className="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Calculate Your Savings →
          </Link>
          <Link
            href="/faq"
            className="rounded-lg border border-slate-700 px-6 py-3 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-900"
          >
            How the Math Works
          </Link>
        </div>
      </section>

      <section className="mt-20 grid gap-6 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition hover:border-slate-700"
          >
            <h2 className="text-base font-semibold text-white">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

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

const PROVIDERS = ["OpenAI", "Anthropic", "Google Gemini", "Mistral", "DeepSeek", "Groq"];

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
      <section className="animate-fade-in-up max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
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
            className="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/50 transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-emerald-500/25 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Calculate Your Savings →
          </Link>
          <Link
            href="/faq"
            className="rounded-lg border border-slate-700 px-6 py-3 text-sm font-medium text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-500 hover:bg-slate-900 active:translate-y-0"
          >
            How the Math Works
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Verified Pricing:
          </span>
          {PROVIDERS.map((provider) => (
            <span
              key={provider}
              className="rounded-md border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
            >
              {provider}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-20 grid gap-6 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:bg-slate-900/80 hover:shadow-xl hover:shadow-emerald-950/20"
          >
            <h2 className="text-base font-semibold text-white transition-colors group-hover:text-emerald-300">
              {f.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

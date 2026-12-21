import Link from "next/link";

const FEATURES = [
  {
    badge: "01 · Pricing",
    title: "6-Provider Verified Catalog",
    desc: "Official per-1M token, prompt cache, and Batch API rates for OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq.",
  },
  {
    badge: "02 · AI Intake",
    title: "Plain-English AI Intake",
    desc: "Describe your workloads naturally or enter them manually. Every inferred vs. missing field is flagged for your confirmation.",
  },
  {
    badge: "03 · Math Engine",
    title: "Zero Double-Counting Engine",
    desc: "Strict 5-step deterministic pipeline: quality-compatible downgrade → caching → batching → smart routing → committed capacity.",
  },
  {
    badge: "04 · Sharing",
    title: "Shareable Privacy-First Reports",
    desc: "Generate a clean public /report/[id] link for your team. Email, company, and lead details are never exposed publicly.",
  },
];

const PROVIDERS = ["OpenAI", "Anthropic", "Google Gemini", "Mistral", "DeepSeek", "Groq"];

export default function LandingPage() {
  return (
    <main className="relative mx-auto max-w-6xl overflow-hidden px-6 pt-8 pb-16 sm:pt-12 sm:pb-20">
      {/* Subtle decorative light-mode gradient orb */}
      <div
        aria-hidden="true"
        className="animate-soft-glow pointer-events-none absolute -top-24 right-0 -z-10 h-80 w-80 rounded-full bg-gradient-to-tr from-indigo-200/50 via-teal-100/50 to-amber-100/40 blur-3xl"
      />

      <section className="animate-fade-in-up max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 shadow-sm">
          <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
          Deterministic AI FinOps · No Fabricated Benchmarks
        </span>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Stop overpaying for{" "}
          <span className="animate-gradient-text bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-500 bg-clip-text text-transparent">
            frontier models
          </span>{" "}
          on routine AI traffic.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-slate-600">
          Model your exact monthly LLM workloads, test quality-safe downgrades, prompt caching,
          24-hour batching, and smart routing—backed by transparent, deterministic math.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/optimize"
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/30 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Calculate Your Savings →
          </Link>
          <Link
            href="/faq"
            className="rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-700 active:translate-y-0"
          >
            How the Math Works
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Verified Pricing:
          </span>
          {PROVIDERS.map((provider) => (
            <span
              key={provider}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700"
            >
              {provider}
            </span>
          ))}
        </div>
      </section>

      <section className="animate-fade-in-up-delay mt-20 grid gap-6 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-100/70"
          >
            <span className="inline-block rounded-md bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
              {f.badge}
            </span>
            <h2 className="mt-3 text-base font-bold text-slate-900 transition-colors group-hover:text-indigo-700">
              {f.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

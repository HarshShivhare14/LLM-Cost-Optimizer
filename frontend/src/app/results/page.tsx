"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { LeadCaptureCard } from "@/components/LeadCaptureCard";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import type { OptimizationResponse } from "@/lib/types";

const LATEST_RESULT_STORAGE_KEY = "llm-cost-optimizer.latestResult.v1";

export default function ResultsPage() {
  const [result, setResult] = useState<OptimizationResponse | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(LATEST_RESULT_STORAGE_KEY);
        if (raw) setResult(JSON.parse(raw));
      } catch {
        // Ignore malformed storage
      }
      setLoaded(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!loaded) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-16 text-sm text-slate-500">
        Loading optimization results...
      </main>
    );
  }

  if (!result) {
    return (
      <main className="animate-fade-in-up mx-auto max-w-4xl px-6 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">No optimization run yet</h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter your AI workloads first to calculate deterministic savings.
          </p>
          <Link
            href="/optimize"
            className="mt-6 inline-block rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            Go to Workload Input →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="animate-fade-in-up mx-auto max-w-6xl space-y-8 px-6 py-7">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-teal-50 px-3 py-0.5 text-xs font-semibold text-teal-700">
            Step 2 of 2 · Deterministic Savings Report
          </span>
          <h1 className="mt-2 bg-gradient-to-r from-indigo-700 via-violet-600 to-teal-600 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            Optimization Results
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic 5-step cost analysis with zero double-counting.
          </p>
        </div>
        <Link
          href="/optimize"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-700"
        >
          ← Edit Workloads
        </Link>
      </header>

      <ResultsDashboard data={result} />

      <LeadCaptureCard optimization={result} />
    </main>
  );
}

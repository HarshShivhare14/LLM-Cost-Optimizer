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
      <main className="mx-auto max-w-6xl px-6 py-16 text-sm text-slate-400">
        Loading optimization results...
      </main>
    );
  }

  if (!result) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-white">No optimization run yet</h1>
        <p className="mt-2 text-sm text-slate-400">
          Enter your AI workloads first to calculate deterministic savings.
        </p>
        <Link
          href="/optimize"
          className="mt-6 inline-block rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          Go to Workload Input →
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Optimization Results</h1>
          <p className="mt-1 text-sm text-slate-400">
            Deterministic 5-step cost analysis with zero double-counting.
          </p>
        </div>
        <Link
          href="/optimize"
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
        >
          ← Edit Workloads
        </Link>
      </header>

      <ResultsDashboard data={result} />

      <LeadCaptureCard optimization={result} />
    </main>
  );
}

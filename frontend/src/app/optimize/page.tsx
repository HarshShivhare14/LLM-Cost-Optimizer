"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { AIIntakePanel } from "@/components/AIIntakePanel";
import { WorkloadBuilder } from "@/components/WorkloadBuilder";
import { fetchCatalogModels, runOptimization } from "@/lib/api";
import type { CatalogModel, WorkloadLine } from "@/lib/types";

const WORKLOADS_STORAGE_KEY = "llm-cost-optimizer.workloads.v1";
const INTAKE_TEXT_STORAGE_KEY = "llm-cost-optimizer.intakeText.v1";
const LATEST_RESULT_STORAGE_KEY = "llm-cost-optimizer.latestResult.v1";

export default function OptimizePage() {
  const router = useRouter();
  const [models, setModels] = useState<CatalogModel[]>([]);
  const [workloads, setWorkloads] = useState<WorkloadLine[]>([]);
  const [intakeDescription, setIntakeDescription] = useState("");
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedWorkloads = localStorage.getItem(WORKLOADS_STORAGE_KEY);
        if (savedWorkloads) setWorkloads(JSON.parse(savedWorkloads));
        const savedText = localStorage.getItem(INTAKE_TEXT_STORAGE_KEY);
        if (savedText) setIntakeDescription(savedText);
      } catch {
        // Ignore malformed storage
      }
      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(WORKLOADS_STORAGE_KEY, JSON.stringify(workloads));
  }, [workloads, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(INTAKE_TEXT_STORAGE_KEY, intakeDescription);
  }, [intakeDescription, hydrated]);

  useEffect(() => {
    fetchCatalogModels()
      .then(setModels)
      .catch(() => setModels([]));
  }, []);

  const handleCalculate = async () => {
    if (workloads.length === 0) {
      setCalcError("Add at least one workload line before running optimization.");
      return;
    }
    setCalcError(null);
    setCalculating(true);
    try {
      const result = await runOptimization(workloads);
      localStorage.setItem(LATEST_RESULT_STORAGE_KEY, JSON.stringify(result));
      router.push("/results");
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : "Failed to calculate optimization.");
    } finally {
      setCalculating(false);
    }
  };

  return (
    <main className="animate-fade-in-up mx-auto max-w-6xl space-y-6 px-6 py-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-block rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700">
            Step 1 of 2 · Workload Configuration
          </span>
          <h1 className="mt-2 bg-gradient-to-r from-indigo-700 via-violet-600 to-teal-600 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            Workload Intake &amp; Review
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Describe your workloads in plain English or add them manually, then run deterministic
            optimization.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCalculate}
          disabled={calculating || workloads.length === 0}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/30 active:translate-y-0 disabled:translate-y-0 disabled:opacity-50"
        >
          {calculating ? "Calculating..." : `Calculate Optimization (${workloads.length}) →`}
        </button>
      </header>

      {calcError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {calcError}
        </div>
      )}

      <AIIntakePanel
        models={models}
        description={intakeDescription}
        onDescriptionChange={setIntakeDescription}
        onConfirmWorkloads={(lines) => setWorkloads((prev) => [...prev, ...lines])}
      />

      <WorkloadBuilder models={models} workloads={workloads} onChange={setWorkloads} />
    </main>
  );
}

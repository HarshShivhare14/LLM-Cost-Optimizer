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
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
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
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Workload Intake &amp; Review
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Describe your workloads in plain English or add them manually, then run deterministic
            optimization.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCalculate}
          disabled={calculating || workloads.length === 0}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-emerald-500 disabled:opacity-50"
        >
          {calculating ? "Calculating..." : `Calculate Optimization (${workloads.length}) →`}
        </button>
      </header>

      {fallbackNotice && (
        <div
          role="status"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200"
        >
          {fallbackNotice}
        </div>
      )}

      {calcError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
        >
          {calcError}
        </div>
      )}

      <AIIntakePanel
        models={models}
        description={intakeDescription}
        onDescriptionChange={setIntakeDescription}
        onConfirmWorkloads={(lines) => {
          setWorkloads((prev) => [...prev, ...lines]);
          setFallbackNotice(null);
        }}
        onFallbackToManual={(reason) => setFallbackNotice(reason)}
      />

      <WorkloadBuilder models={models} workloads={workloads} onChange={setWorkloads} />
    </main>
  );
}

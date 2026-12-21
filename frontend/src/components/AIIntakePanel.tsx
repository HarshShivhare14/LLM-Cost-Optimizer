"use client";

import React, { useState } from "react";
import { parsePlainEnglishIntake } from "@/lib/api";
import type {
  AIExtractedWorkload,
  CatalogModel,
  FieldProvenance,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";

interface Props {
  models: CatalogModel[];
  description: string;
  onDescriptionChange: (value: string) => void;
  onConfirmWorkloads: (lines: WorkloadLine[]) => void;
}

const PROVENANCE_BADGE: Record<FieldProvenance, string> = {
  user_provided: "bg-teal-50 text-teal-700 border-teal-200",
  inferred: "bg-amber-50 text-amber-700 border-amber-200",
  missing: "bg-rose-50 text-rose-700 border-rose-200",
};

export function AIIntakePanel({
  models,
  description,
  onDescriptionChange,
  onConfirmWorkloads,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [drafts, setDrafts] = useState<AIExtractedWorkload[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);

  const handleExtract = async () => {
    if (loading || !description.trim()) return;
    setErrorMsg(null);
    setFallbackReason(null);
    setLoading(true);
    try {
      const result = await parsePlainEnglishIntake(description);
      if (result.status === "fallback_to_manual") {
        setDrafts([]);
        setFallbackReason(
          result.fallback_reason ?? "AI intake unavailable. Switched to manual workload entry."
        );
        return;
      }
      setDrafts(result.workloads);
    } catch (err) {
      setFallbackReason(
        err instanceof Error
          ? err.message
          : "Network error during AI intake. Switched to manual workload entry."
      );
    } finally {
      setLoading(false);
    }
  };

  const updateDraft = (index: number, patch: Partial<AIExtractedWorkload>) => {
    setDrafts((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handleConfirm = () => {
    const converted: WorkloadLine[] = [];
    for (const draft of drafts) {
      if (
        !draft.provider ||
        !draft.model_id ||
        !draft.monthly_requests ||
        !draft.avg_input_tokens ||
        !draft.avg_output_tokens ||
        !draft.task_type ||
        !draft.quality_requirement ||
        draft.repeated_prefix_pct === null ||
        draft.batch_eligible_pct === null
      ) {
        setErrorMsg(
          "Please fill all missing (red) fields before confirming and adding workloads."
        );
        return;
      }
      converted.push({
        id: crypto.randomUUID(),
        workload_name: draft.workload_name || `${draft.task_type} workload`,
        provider: draft.provider,
        model_id: draft.model_id,
        monthly_requests: draft.monthly_requests,
        avg_input_tokens: draft.avg_input_tokens,
        avg_output_tokens: draft.avg_output_tokens,
        task_type: draft.task_type,
        quality_requirement: draft.quality_requirement,
        repeated_prefix_pct: draft.repeated_prefix_pct,
        batch_eligible_pct: draft.batch_eligible_pct,
        provenance: draft.field_provenance,
      });
    }
    setDrafts([]);
    setErrorMsg(null);
    onConfirmWorkloads(converted);
  };

  const providers = Array.from(new Set(models.map((m) => m.provider)));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
            AI Assisted
          </span>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Plain-English AI Workload Intake</h2>
          <p className="text-sm text-slate-600">
            Describe your AI workloads in plain English. Inferred vs. user-provided vs. missing
            fields are flagged for your review before calculation.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onDescriptionChange(
              "We use OpenAI GPT-4o for 50,000 customer support chats monthly (2,000 input tokens, 500 output tokens) with 40% repeated system prompts, and 30% batchable within 24 hours."
            )
          }
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
        >
          Try Example
        </button>
      </div>

      <textarea
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        rows={3}
        maxLength={2000}
        placeholder='e.g. "We use GPT-4-class models for 40,000 support chats monthly with long system prompts and run nightly summarization for 200,000 tickets."'
        className="mt-4 w-full rounded-xl border border-slate-300 bg-slate-50/70 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{description.length} / 2000 chars</span>
        <button
          type="button"
          onClick={handleExtract}
          disabled={loading || !description.trim()}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-500 hover:shadow-md hover:shadow-indigo-500/20 active:translate-y-0 disabled:translate-y-0 disabled:opacity-50"
        >
          {loading ? "Extracting..." : "Extract Workloads"}
        </button>
      </div>

      {fallbackReason && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-medium text-amber-800"
        >
          <span>{fallbackReason}</span>
          <button
            type="button"
            onClick={handleExtract}
            disabled={loading || !description.trim()}
            className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-800 shadow-sm transition-all hover:bg-amber-100 disabled:opacity-50"
          >
            Retry AI Extraction
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {drafts.length > 0 && (
        <div className="animate-fade-in-up mt-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Review &amp; Confirm Extracted Workloads
          </h3>
          {drafts.map((draft, idx) => {
            const prov = draft.field_provenance ?? {};
            const badge = (field: string) => {
              const p: FieldProvenance = prov[field] ?? "missing";
              return (
                <span className={`ml-2 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${PROVENANCE_BADGE[p]}`}>
                  {p.replace("_", " ")}
                </span>
              );
            };
            return (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="grid gap-3 md:grid-cols-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600">Provider {badge("provider")}</label>
                    <select
                      value={draft.provider ?? ""}
                      onChange={(e) => updateDraft(idx, { provider: e.target.value || null })}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Select provider</option>
                      {providers.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">Model {badge("model_id")}</label>
                    <select
                      value={draft.model_id ?? ""}
                      onChange={(e) => updateDraft(idx, { model_id: e.target.value || null })}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Select model</option>
                      {models
                        .filter((m) => !draft.provider || m.provider === draft.provider)
                        .map((m) => (
                          <option key={m.model_id} value={m.model_id}>
                            {m.display_name} ({m.model_id})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Monthly Requests {badge("monthly_requests")}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={draft.monthly_requests ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          monthly_requests: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Avg Input Tokens {badge("avg_input_tokens")}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={draft.avg_input_tokens ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          avg_input_tokens: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Avg Output Tokens {badge("avg_output_tokens")}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={draft.avg_output_tokens ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          avg_output_tokens: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">Task Type {badge("task_type")}</label>
                    <select
                      value={draft.task_type ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, { task_type: (e.target.value as TaskType) || null })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Select task</option>
                      <option value="chat">Chat</option>
                      <option value="classification">Classification / Extraction</option>
                      <option value="summarization">Summarization</option>
                      <option value="code_generation">Code Generation</option>
                      <option value="rag_qa">RAG / Q&amp;A</option>
                      <option value="agentic">Agentic / Multi-step</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Quality Requirement {badge("quality_requirement")}
                    </label>
                    <select
                      value={draft.quality_requirement ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          quality_requirement: (e.target.value as QualityRequirement) || null,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Select quality</option>
                      <option value="must_stay_frontier">Must stay frontier</option>
                      <option value="good_enough">Good enough is fine</option>
                      <option value="cheapest_that_works">Cheapest that works</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Repeated Prefix % {badge("repeated_prefix_pct")}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draft.repeated_prefix_pct ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          repeated_prefix_pct:
                            e.target.value !== "" ? Number(e.target.value) : null,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Batch Eligible (24h) % {badge("batch_eligible_pct")}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draft.batch_eligible_pct ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          batch_eligible_pct:
                            e.target.value !== "" ? Number(e.target.value) : null,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-500 hover:shadow-md active:translate-y-0"
          >
            Confirm &amp; Add to Workloads
          </button>
        </div>
      )}
    </section>
  );
}

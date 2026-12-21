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
  user_provided: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  inferred: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  missing: "bg-rose-500/15 text-rose-300 border-rose-500/30",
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
    if (loading || !description.trim()) return; // Prevent duplicate in-flight AI requests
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
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">Plain-English AI Workload Intake</h2>
          <p className="text-sm text-slate-400">
            Describe your AI workloads in plain English. Inferred vs. user-provided vs. missing
            fields are flagged for your review before calculation.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onDescriptionChange(
              "We use OpenAI GPT-4o for 50,000 customer support chats monthly (2,000 input tokens, 500 output tokens) with 40% repeated system prompts, and run nightly summarization for 200,000 tickets."
            )
          }
          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition-all hover:border-slate-500 hover:bg-slate-800 hover:text-white"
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
        className="mt-4 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500 transition-all focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
      />

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-slate-500">{description.length} / 2000 chars</span>
        <button
          type="button"
          onClick={handleExtract}
          disabled={loading || !description.trim()}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-md hover:shadow-emerald-500/20 active:translate-y-0 disabled:translate-y-0 disabled:opacity-50"
        >
          {loading ? "Extracting..." : "Extract Workloads"}
        </button>
      </div>

      {fallbackReason && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
        >
          <span>{fallbackReason}</span>
          <button
            type="button"
            onClick={handleExtract}
            disabled={loading || !description.trim()}
            className="rounded border border-amber-400/40 bg-amber-500/20 px-3 py-1 font-medium text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
          >
            Retry AI Extraction
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
          {errorMsg}
        </div>
      )}

      {drafts.length > 0 && (
        <div className="mt-6 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Review &amp; Confirm Extracted Workloads
          </h3>
          {drafts.map((draft, idx) => {
            const prov = draft.field_provenance ?? {};
            const badge = (field: string) => {
              const p: FieldProvenance = prov[field] ?? "missing";
              return (
                <span className={`ml-2 rounded border px-1.5 py-0.5 text-[10px] ${PROVENANCE_BADGE[p]}`}>
                  {p.replace("_", " ")}
                </span>
              );
            };
            return (
              <div key={idx} className="rounded-lg border border-slate-700 bg-slate-950 p-4">
                <div className="grid gap-3 md:grid-cols-3">
                  <div>
                    <label className="text-xs text-slate-400">Provider {badge("provider")}</label>
                    <select
                      value={draft.provider ?? ""}
                      onChange={(e) => updateDraft(idx, { provider: e.target.value || null })}
                      className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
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
                    <label className="text-xs text-slate-400">Model {badge("model_id")}</label>
                    <select
                      value={draft.model_id ?? ""}
                      onChange={(e) => updateDraft(idx, { model_id: e.target.value || null })}
                      className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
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
                    <label className="text-xs text-slate-400">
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
                      className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">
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
                      className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">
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
                      className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Task Type {badge("task_type")}</label>
                    <select
                      value={draft.task_type ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, { task_type: (e.target.value as TaskType) || null })
                      }
                      className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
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
                    <label className="text-xs text-slate-400">
                      Quality Requirement {badge("quality_requirement")}
                    </label>
                    <select
                      value={draft.quality_requirement ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          quality_requirement: (e.target.value as QualityRequirement) || null,
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
                    >
                      <option value="">Select quality</option>
                      <option value="must_stay_frontier">Must stay frontier</option>
                      <option value="good_enough">Good enough is fine</option>
                      <option value="cheapest_that_works">Cheapest that works</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">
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
                      className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">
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
                      className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
                    />
                  </div>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Confirm &amp; Add to Workloads
          </button>
        </div>
      )}
    </section>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import { validateWorkloadLines } from "@/lib/api";
import type {
  CatalogModel,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";

interface Props {
  models: CatalogModel[];
  workloads: WorkloadLine[];
  onChange: (next: WorkloadLine[]) => void;
}

const DEFAULT_LINE = (models: CatalogModel[]): Omit<WorkloadLine, "id"> => {
  const first = models[0];
  return {
    workload_name: "Support Chat",
    provider: first?.provider ?? "openai",
    model_id: first?.model_id ?? "gpt-4o",
    monthly_requests: 40000,
    avg_input_tokens: 800,
    avg_output_tokens: 250,
    task_type: "chat",
    quality_requirement: "good_enough",
    repeated_prefix_pct: 40,
    batch_eligible_pct: 0,
  };
};

export function WorkloadBuilder({ models, workloads, onChange }: Props) {
  const [form, setForm] = useState<Omit<WorkloadLine, "id">>(() => DEFAULT_LINE(models));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modelSearch, setModelSearch] = useState("");
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const providers = useMemo(
    () => Array.from(new Set(models.map((m) => m.provider))),
    [models]
  );

  const filteredModels = useMemo(() => {
    const q = modelSearch.toLowerCase().trim();
    return models.filter((m) => {
      if (form.provider && m.provider !== form.provider && !q) return false;
      if (!q) return true;
      return (
        m.display_name.toLowerCase().includes(q) ||
        m.model_id.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q)
      );
    });
  }, [models, form.provider, modelSearch]);

  const validateForm = (): string | null => {
    if (!form.workload_name.trim()) return "Workload name is required.";
    if (!form.provider || !form.model_id) return "Provider and model are required.";
    if (form.monthly_requests <= 0 || !Number.isFinite(form.monthly_requests)) {
      return "Monthly requests must be greater than 0.";
    }
    if (form.avg_input_tokens <= 0 || form.avg_output_tokens <= 0) {
      return "Average input and output tokens must be greater than 0.";
    }
    if (form.repeated_prefix_pct < 0 || form.repeated_prefix_pct > 100) {
      return "Repeated prefix percentage must be between 0 and 100.";
    }
    if (form.batch_eligible_pct < 0 || form.batch_eligible_pct > 100) {
      return "Batch eligible percentage must be between 0 and 100.";
    }
    return null;
  };

  const handleSaveLine = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateForm();
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    if (editingId) {
      onChange(workloads.map((w) => (w.id === editingId ? { ...form, id: editingId } : w)));
      setEditingId(null);
    } else {
      onChange([...workloads, { ...form, id: crypto.randomUUID() }]);
    }
    setForm(DEFAULT_LINE(models));
    setModelSearch("");
  };

  const handleEdit = (line: WorkloadLine) => {
    const { id, ...rest } = line;
    delete rest.provenance;
    setForm(rest);
    setEditingId(id);
    setErrorMsg(null);
  };

  const handleDuplicate = (line: WorkloadLine) => {
    onChange([
      ...workloads,
      { ...line, id: crypto.randomUUID(), workload_name: `${line.workload_name} (Copy)` },
    ]);
  };

  const handleDelete = (id: string) => {
    onChange(workloads.filter((w) => w.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setForm(DEFAULT_LINE(models));
    }
  };

  const handleReviewValidate = async () => {
    setErrorMsg(null);
    setValidationMsg(null);
    try {
      const res = await validateWorkloadLines(workloads);
      setValidationMsg(
        `Validated ${res.count} workload line(s) totaling ${res.total_monthly_requests.toLocaleString()} monthly requests.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Validation failed");
    }
  };

  return (
    <section className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/70 p-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Manual Workload Input</h2>
        <p className="text-sm text-slate-400">
          Add, edit, duplicate, or remove workload lines. Form state persists automatically across
          browser reloads.
        </p>
      </div>

      <form onSubmit={handleSaveLine} className="space-y-4 rounded-lg border border-slate-800 bg-slate-950 p-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs text-slate-400">Workload Name</label>
            <input
              type="text"
              value={form.workload_name}
              onChange={(e) => setForm({ ...form, workload_name: e.target.value })}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">1. Current Provider</label>
            <select
              value={form.provider}
              onChange={(e) => {
                const nextProvider = e.target.value;
                const firstForProvider = models.find((m) => m.provider === nextProvider);
                setForm({
                  ...form,
                  provider: nextProvider,
                  model_id: firstForProvider?.model_id ?? form.model_id,
                });
              }}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            >
              {providers.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">2. Search &amp; Select Current Model</label>
            <input
              type="text"
              value={modelSearch}
              onChange={(e) => setModelSearch(e.target.value)}
              placeholder="Search models..."
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs"
            />
            <select
              value={form.model_id}
              onChange={(e) => {
                const picked = models.find((m) => m.model_id === e.target.value);
                setForm({
                  ...form,
                  model_id: e.target.value,
                  provider: picked?.provider ?? form.provider,
                });
              }}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            >
              {filteredModels.map((m) => (
                <option key={m.model_id} value={m.model_id}>
                  {m.display_name} ({m.provider}) — ${m.input_price_per_1m}/1M in
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">3. Monthly Requests</label>
            <input
              type="number"
              min={1}
              value={form.monthly_requests}
              onChange={(e) => setForm({ ...form, monthly_requests: Number(e.target.value) })}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">4. Avg Input Tokens / Request</label>
            <input
              type="number"
              min={1}
              value={form.avg_input_tokens}
              onChange={(e) => setForm({ ...form, avg_input_tokens: Number(e.target.value) })}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">5. Avg Output Tokens / Request</label>
            <input
              type="number"
              min={1}
              value={form.avg_output_tokens}
              onChange={(e) => setForm({ ...form, avg_output_tokens: Number(e.target.value) })}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">6. Task Type</label>
            <select
              value={form.task_type}
              onChange={(e) => setForm({ ...form, task_type: e.target.value as TaskType })}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            >
              <option value="chat">Chat</option>
              <option value="classification">Classification / Extraction</option>
              <option value="summarization">Summarization</option>
              <option value="code_generation">Code Generation</option>
              <option value="rag_qa">RAG / Q&amp;A</option>
              <option value="agentic">Agentic / Multi-step</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">7. Quality Requirement</label>
            <select
              value={form.quality_requirement}
              onChange={(e) =>
                setForm({ ...form, quality_requirement: e.target.value as QualityRequirement })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            >
              <option value="must_stay_frontier">Must stay frontier</option>
              <option value="good_enough">Good enough is fine</option>
              <option value="cheapest_that_works">Cheapest that works</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400">8. Repeated Input Prefix (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.repeated_prefix_pct}
              onChange={(e) => setForm({ ...form, repeated_prefix_pct: Number(e.target.value) })}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">9. Can Wait 24h (Batchable %)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.batch_eligible_pct}
              onChange={(e) => setForm({ ...form, batch_eligible_pct: Number(e.target.value) })}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="rounded border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-md hover:shadow-emerald-500/20 active:translate-y-0"
          >
            {editingId ? "Update Workload Line" : "Add Workload Line"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(DEFAULT_LINE(models));
              }}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Review Entered Workloads */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">
            Entered Workloads ({workloads.length})
          </h3>
          {workloads.length > 0 && (
            <button
              type="button"
              onClick={handleReviewValidate}
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              Review &amp; Validate All
            </button>
          )}
        </div>

        {validationMsg && (
          <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
            {validationMsg}
          </div>
        )}

        {workloads.length === 0 ? (
          <p className="text-sm text-slate-500">
            No workloads added yet. Use the form above or Plain-English AI Intake.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400">
                <tr>
                  <th className="p-2.5">Workload</th>
                  <th className="p-2.5">Model</th>
                  <th className="p-2.5">Requests/mo</th>
                  <th className="p-2.5">Tokens (In/Out)</th>
                  <th className="p-2.5">Task &amp; Quality</th>
                  <th className="p-2.5">Cache / Batch</th>
                  <th className="p-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {workloads.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-900/50">
                    <td className="p-2.5 font-medium text-white">{w.workload_name}</td>
                    <td className="p-2.5">
                      {w.provider} / {w.model_id}
                    </td>
                    <td className="p-2.5">{w.monthly_requests.toLocaleString()}</td>
                    <td className="p-2.5">
                      {w.avg_input_tokens} / {w.avg_output_tokens}
                    </td>
                    <td className="p-2.5">
                      {w.task_type} · {w.quality_requirement}
                    </td>
                    <td className="p-2.5">
                      {w.repeated_prefix_pct}% / {w.batch_eligible_pct}%
                    </td>
                    <td className="space-x-1.5 p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleEdit(w)}
                        className="rounded px-2 py-1 text-sky-400 transition-colors hover:bg-sky-500/15 hover:text-sky-300"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(w)}
                        className="rounded px-2 py-1 text-amber-400 transition-colors hover:bg-amber-500/15 hover:text-amber-300"
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(w.id)}
                        className="rounded px-2 py-1 text-rose-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

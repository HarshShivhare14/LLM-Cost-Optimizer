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

  const inputClass =
    "mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

  return (
    <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div>
        <span className="inline-block rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
          Manual Builder
        </span>
        <h2 className="mt-1 text-lg font-bold text-slate-900">Manual Workload Input</h2>
        <p className="text-sm text-slate-600">
          Add, edit, duplicate, or remove workload lines. Form state persists automatically across
          browser reloads.
        </p>
      </div>

      <form
        onSubmit={handleSaveLine}
        className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-slate-600">Workload Name</label>
            <input
              type="text"
              value={form.workload_name}
              onChange={(e) => setForm({ ...form, workload_name: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">1. Current Provider</label>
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
              className={inputClass}
            >
              {providers.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">
              2. Search &amp; Select Current Model
            </label>
            <input
              type="text"
              value={modelSearch}
              onChange={(e) => setModelSearch(e.target.value)}
              placeholder="Search models..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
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
              className={inputClass}
            >
              {filteredModels.map((m) => (
                <option key={m.model_id} value={m.model_id}>
                  {m.display_name} ({m.provider}) — ${m.input_price_per_1m}/1M in
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">3. Monthly Requests</label>
            <input
              type="number"
              min={1}
              value={form.monthly_requests}
              onChange={(e) => setForm({ ...form, monthly_requests: Number(e.target.value) })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">
              4. Avg Input Tokens / Request
            </label>
            <input
              type="number"
              min={1}
              value={form.avg_input_tokens}
              onChange={(e) => setForm({ ...form, avg_input_tokens: Number(e.target.value) })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">
              5. Avg Output Tokens / Request
            </label>
            <input
              type="number"
              min={1}
              value={form.avg_output_tokens}
              onChange={(e) => setForm({ ...form, avg_output_tokens: Number(e.target.value) })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">6. Task Type</label>
            <select
              value={form.task_type}
              onChange={(e) => setForm({ ...form, task_type: e.target.value as TaskType })}
              className={inputClass}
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
            <label className="text-xs font-semibold text-slate-600">7. Quality Requirement</label>
            <select
              value={form.quality_requirement}
              onChange={(e) =>
                setForm({ ...form, quality_requirement: e.target.value as QualityRequirement })
              }
              className={inputClass}
            >
              <option value="must_stay_frontier">Must stay frontier</option>
              <option value="good_enough">Good enough is fine</option>
              <option value="cheapest_that_works">Cheapest that works</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">
              8. Repeated Input Prefix (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.repeated_prefix_pct}
              onChange={(e) => setForm({ ...form, repeated_prefix_pct: Number(e.target.value) })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">
              9. Can Wait 24h (Batchable %)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.batch_eligible_pct}
              onChange={(e) => setForm({ ...form, batch_eligible_pct: Number(e.target.value) })}
              className={inputClass}
            />
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-500 hover:shadow-md active:translate-y-0"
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
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Review Entered Workloads */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">
            Entered Workloads ({workloads.length})
          </h3>
          {workloads.length > 0 && (
            <button
              type="button"
              onClick={handleReviewValidate}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
            >
              Review &amp; Validate All
            </button>
          )}
        </div>

        {validationMsg && (
          <div className="rounded-lg border border-teal-200 bg-teal-50 p-2.5 text-xs font-medium text-teal-800">
            {validationMsg}
          </div>
        )}

        {workloads.length === 0 ? (
          <p className="text-sm text-slate-500">
            No workloads added yet. Use the form above or Plain-English AI Intake.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-100/80 text-slate-600">
                <tr>
                  <th className="p-3 font-semibold">Workload</th>
                  <th className="p-3 font-semibold">Model</th>
                  <th className="p-3 font-semibold">Requests/mo</th>
                  <th className="p-3 font-semibold">Tokens (In/Out)</th>
                  <th className="p-3 font-semibold">Task &amp; Quality</th>
                  <th className="p-3 font-semibold">Cache / Batch</th>
                  <th className="p-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {workloads.map((w) => (
                  <tr key={w.id} className="transition-colors hover:bg-indigo-50/40">
                    <td className="p-3 font-semibold text-slate-900">{w.workload_name}</td>
                    <td className="p-3">
                      {w.provider} / {w.model_id}
                    </td>
                    <td className="p-3">{w.monthly_requests.toLocaleString()}</td>
                    <td className="p-3">
                      {w.avg_input_tokens} / {w.avg_output_tokens}
                    </td>
                    <td className="p-3">
                      {w.task_type} · {w.quality_requirement}
                    </td>
                    <td className="p-3">
                      {w.repeated_prefix_pct}% / {w.batch_eligible_pct}%
                    </td>
                    <td className="space-x-1.5 p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleEdit(w)}
                        className="rounded-md px-2 py-1 font-medium text-indigo-600 transition-colors hover:bg-indigo-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(w)}
                        className="rounded-md px-2 py-1 font-medium text-amber-600 transition-colors hover:bg-amber-50"
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(w.id)}
                        className="rounded-md px-2 py-1 font-medium text-rose-600 transition-colors hover:bg-rose-50"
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

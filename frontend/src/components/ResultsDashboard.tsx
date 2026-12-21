"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { subscribePriceDrop } from "@/lib/api";
import type { OptimizationResponse } from "@/lib/types";

interface Props {
  data: OptimizationResponse;
  isPublicReport?: boolean;
}

const fmtUsd = (val: number) =>
  val.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function ResultsDashboard({ data, isPublicReport = false }: Props) {
  const [alertEmail, setAlertEmail] = useState("");
  const [alertStatus, setAlertStatus] = useState<string | null>(null);
  const [alertError, setAlertError] = useState<string | null>(null);

  const leverChartData = [
    {
      name: "Model Downgrade",
      savings: Number(data.savings_by_lever.model_downgrade_usd.toFixed(2)),
      color: "#10b981",
    },
    {
      name: "Prompt Caching",
      savings: Number(data.savings_by_lever.prompt_caching_usd.toFixed(2)),
      color: "#38bdf8",
    },
    {
      name: "Batch Pricing",
      savings: Number(data.savings_by_lever.batch_processing_usd.toFixed(2)),
      color: "#818cf8",
    },
    {
      name: "Smart Routing (Est.)",
      savings: Number(data.savings_by_lever.smart_routing_usd.toFixed(2)),
      color: "#f59e0b",
    },
  ];

  const handlePriceDropSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError(null);
    setAlertStatus(null);
    try {
      const res = await subscribePriceDrop({ email: alertEmail });
      setAlertStatus(res.message);
      setAlertEmail("");
    } catch (err) {
      setAlertError(err instanceof Error ? err.message : "Subscription failed.");
    }
  };

  return (
    <div className="space-y-8">
      {/* Headline Metrics */}
      <section aria-label="Headline Metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-700">
          <p className="text-xs uppercase tracking-wider text-slate-400">Current Monthly Spend</p>
          <p className="mt-2 text-2xl font-bold text-white">{fmtUsd(data.current_monthly_spend)}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-700">
          <p className="text-xs uppercase tracking-wider text-slate-400">Optimized Monthly Spend</p>
          <p className="mt-2 text-2xl font-bold text-emerald-400">
            {fmtUsd(data.optimized_monthly_spend)}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/50">
          <p className="text-xs uppercase tracking-wider text-emerald-300">Monthly Savings</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {fmtUsd(data.monthly_savings)}{" "}
            <span className="text-sm font-medium text-emerald-300">
              ({data.savings_pct.toFixed(1)}%)
            </span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-700">
          <p className="text-xs uppercase tracking-wider text-slate-400">Annual Savings</p>
          <p className="mt-2 text-2xl font-bold text-white">{fmtUsd(data.annual_savings)}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-700">
          <p className="text-xs uppercase tracking-wider text-slate-400">Savings Percentage</p>
          <p className="mt-2 text-2xl font-bold text-white">{data.savings_pct.toFixed(2)}%</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-700">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total Workloads</p>
          <p className="mt-2 text-2xl font-bold text-white">{data.workloads.length}</p>
        </div>
      </section>

      {/* Conditional Meterline / Honest Efficiency Callout */}
      {data.monthly_savings > 1000 && (
        <section className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-6">
          <span className="inline-block rounded bg-indigo-500/20 px-2 py-0.5 text-xs font-semibold text-indigo-300">
            High-Impact Opportunity (&gt;$1,000/mo)
          </span>
          <h2 className="mt-2 text-lg font-semibold text-white">
            Meterline Automated Routing &amp; FinOps Control Plane
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            With {fmtUsd(data.monthly_savings)}/mo ({fmtUsd(data.annual_savings)}/yr) in projected
            savings, Meterline can automate complexity-based routing, prompt caching, and budget
            guardrails across your LLM providers with zero manual rewrites.
          </p>
        </section>
      )}

      {data.monthly_savings < 50 && (
        <section className="rounded-xl border border-slate-700 bg-slate-900/80 p-6">
          <h2 className="text-base font-semibold text-white">
            Your current LLM setup is already cost-efficient
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Projected savings are under $50/month ({fmtUsd(data.monthly_savings)}/mo). Rather than
            unnecessary migrations, we can notify you when providers drop prices on your active
            models.
          </p>
          {!isPublicReport && (
            <form onSubmit={handlePriceDropSubscribe} className="mt-4 flex flex-wrap gap-2">
              <input
                type="email"
                required
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-64 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
              >
                Notify Me on Price Drops
              </button>
            </form>
          )}
          {alertStatus && <p className="mt-2 text-xs text-emerald-400">{alertStatus}</p>}
          {alertError && <p className="mt-2 text-xs text-rose-400">{alertError}</p>}
        </section>
      )}

      {/* Savings Breakdown Chart + Separate Committed Capacity */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-white">
            Monthly Savings by Optimization Lever (Sequential, No Double-Counting)
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Each lever is calculated sequentially on remaining spend after the previous step.
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leverChartData} margin={{ top: 10, right: 16, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  formatter={(value) => [fmtUsd(Number(value ?? 0)), "Monthly Savings"]}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    color: "#f8fafc",
                  }}
                />
                <Bar dataKey="savings" radius={[6, 6, 0, 0]}>
                  {leverChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-amber-500/30 bg-amber-500/5 p-6">
          <div>
            <span className="inline-block rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-300">
              Assignment Assumption (Separate)
            </span>
            <h3 className="mt-3 text-base font-semibold text-white">
              Meterline Committed Capacity (20%)
            </h3>
            <p className="mt-2 text-3xl font-bold text-amber-300">
              {fmtUsd(data.savings_by_lever.committed_capacity_usd)}
              <span className="text-sm font-normal text-slate-400"> / mo</span>
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Assumed flat 20% discount applied only to remaining eligible list-price spend after
              model downgrade, caching, batching, and routing. Shown separately as a Meterline
              assignment assumption, not a confirmed provider contract.
            </p>
          </div>
        </div>
      </section>

      {/* Per-Workload Breakdown */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Per-Workload Breakdown</h2>
        {data.workloads.map((w, idx) => (
          <article
            key={`${w.workload_name}-${idx}`}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">{w.workload_name}</h3>
                <p className="text-xs text-slate-400">
                  {w.monthly_requests.toLocaleString()} req/mo ·{" "}
                  {w.monthly_input_tokens.toLocaleString()} in tokens ·{" "}
                  {w.monthly_output_tokens.toLocaleString()} out tokens
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-sm font-medium text-slate-200">
                  {w.current_model.display_name} →{" "}
                  <span className="text-emerald-400">{w.recommended_model.display_name}</span>
                </p>
                <p className="text-sm font-semibold text-emerald-400">
                  Saves {fmtUsd(w.monthly_savings)}/mo ({w.savings_pct.toFixed(1)}%)
                </p>
              </div>
            </div>

            <p className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-sm text-slate-300">
              {w.recommendation_reason}
            </p>

            {w.top_alternatives.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Top Eligible Model Alternatives
                </h4>
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  {w.top_alternatives.map((alt) => (
                    <div
                      key={alt.model_id}
                      className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs"
                    >
                      <p className="font-semibold text-white">{alt.display_name}</p>
                      <p className="text-slate-400">
                        {alt.provider} · tier: {alt.quality_tier}
                      </p>
                      <p className="mt-1 text-slate-300">
                        ${alt.input_price_per_1m}/1M in · ${alt.output_price_per_1m}/1M out
                      </p>
                      <p className="mt-1 font-medium text-emerald-400">
                        {fmtUsd(alt.projected_monthly_cost)}/mo (saves{" "}
                        {fmtUsd(alt.monthly_savings_vs_current)})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2 text-xs text-slate-400">
              {w.trade_offs.length > 0 && (
                <div>
                  <span className="font-semibold text-slate-300">Trade-offs:</span>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {w.trade_offs.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
              {w.assumptions.length > 0 && (
                <div>
                  <span className="font-semibold text-slate-300">Calculation Assumptions:</span>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {w.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

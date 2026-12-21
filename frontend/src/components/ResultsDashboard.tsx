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
      color: "#4f46e5",
    },
    {
      name: "Prompt Caching",
      savings: Number(data.savings_by_lever.prompt_caching_usd.toFixed(2)),
      color: "#0d9488",
    },
    {
      name: "Batch Pricing",
      savings: Number(data.savings_by_lever.batch_processing_usd.toFixed(2)),
      color: "#0284c7",
    },
    {
      name: "Smart Routing (Est.)",
      savings: Number(data.savings_by_lever.smart_routing_usd.toFixed(2)),
      color: "#d97706",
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
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Current Monthly Spend
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {fmtUsd(data.current_monthly_spend)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Optimized Monthly Spend
          </p>
          <p className="mt-2 text-2xl font-extrabold text-teal-600">
            {fmtUsd(data.optimized_monthly_spend)}
          </p>
        </div>
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-indigo-50/70 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Monthly Savings
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {fmtUsd(data.monthly_savings)}{" "}
            <span className="text-sm font-bold text-teal-700">
              ({data.savings_pct.toFixed(1)}%)
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Annual Savings
          </p>
          <p className="mt-2 text-2xl font-extrabold text-indigo-600">
            {fmtUsd(data.annual_savings)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Savings Percentage
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {data.savings_pct.toFixed(2)}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Workloads
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{data.workloads.length}</p>
        </div>
      </section>

      {/* Conditional Meterline / Honest Efficiency Callout */}
      {data.monthly_savings > 1000 && (
        <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-teal-50 p-6 shadow-sm">
          <span className="inline-block rounded-md bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            High-Impact Opportunity (&gt;$1,000/mo)
          </span>
          <h2 className="mt-2 text-lg font-bold text-slate-900">
            Meterline Automated Routing &amp; FinOps Control Plane
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            With {fmtUsd(data.monthly_savings)}/mo ({fmtUsd(data.annual_savings)}/yr) in projected
            savings, Meterline can automate complexity-based routing, prompt caching, and budget
            guardrails across your LLM providers with zero manual rewrites.
          </p>
        </section>
      )}

      {data.monthly_savings < 50 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Your current LLM setup is already cost-efficient
          </h2>
          <p className="mt-1 text-sm text-slate-600">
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
                className="w-64 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-500"
              >
                Notify Me on Price Drops
              </button>
            </form>
          )}
          {alertStatus && <p className="mt-2 text-xs font-medium text-teal-700">{alertStatus}</p>}
          {alertError && <p className="mt-2 text-xs font-medium text-rose-600">{alertError}</p>}
        </section>
      )}

      {/* Savings Breakdown Chart + Separate Committed Capacity */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">
            Monthly Savings by Optimization Lever (Sequential, No Double-Counting)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Each lever is calculated sequentially on remaining spend after the previous step.
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leverChartData} margin={{ top: 10, right: 16, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 12 }} />
                <YAxis tick={{ fill: "#475569", fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  formatter={(value) => [fmtUsd(Number(value ?? 0)), "Monthly Savings"]}
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#cbd5e1",
                    borderRadius: "10px",
                    color: "#0f172a",
                  }}
                />
                <Bar dataKey="savings" radius={[8, 8, 0, 0]}>
                  {leverChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/70 p-6 shadow-sm">
          <div>
            <span className="inline-block rounded-md bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              Assignment Assumption (Separate)
            </span>
            <h3 className="mt-3 text-base font-bold text-slate-900">
              Meterline Committed Capacity (20%)
            </h3>
            <p className="mt-2 text-3xl font-extrabold text-amber-700">
              {fmtUsd(data.savings_by_lever.committed_capacity_usd)}
              <span className="text-sm font-medium text-slate-500"> / mo</span>
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              Assumed flat 20% discount applied only to remaining eligible list-price spend after
              model downgrade, caching, batching, and routing. Shown separately as a Meterline
              assignment assumption, not a confirmed provider contract.
            </p>
          </div>
        </div>
      </section>

      {/* Per-Workload Breakdown */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Per-Workload Breakdown</h2>
        {data.workloads.map((w, idx) => (
          <article
            key={`${w.workload_name}-${idx}`}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:border-indigo-200 hover:shadow-md"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{w.workload_name}</h3>
                <p className="text-xs text-slate-500">
                  {w.monthly_requests.toLocaleString()} req/mo ·{" "}
                  {w.monthly_input_tokens.toLocaleString()} in tokens ·{" "}
                  {w.monthly_output_tokens.toLocaleString()} out tokens
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-sm font-semibold text-slate-700">
                  {w.current_model.display_name} →{" "}
                  <span className="text-indigo-600">{w.recommended_model.display_name}</span>
                </p>
                <p className="text-sm font-bold text-teal-600">
                  Saves {fmtUsd(w.monthly_savings)}/mo ({w.savings_pct.toFixed(1)}%)
                </p>
              </div>
            </div>

            <p className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700">
              {w.recommendation_reason}
            </p>

            {w.top_alternatives.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Top Eligible Model Alternatives
                </h4>
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  {w.top_alternatives.map((alt) => (
                    <div
                      key={alt.model_id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-white hover:shadow-sm"
                    >
                      <p className="font-bold text-slate-900">{alt.display_name}</p>
                      <p className="text-slate-500">
                        {alt.provider} · tier: {alt.quality_tier}
                      </p>
                      <p className="mt-1 text-slate-600">
                        ${alt.input_price_per_1m}/1M in · ${alt.output_price_per_1m}/1M out
                      </p>
                      <p className="mt-1 font-semibold text-teal-700">
                        {fmtUsd(alt.projected_monthly_cost)}/mo (saves{" "}
                        {fmtUsd(alt.monthly_savings_vs_current)})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-4 text-xs text-slate-600 md:grid-cols-2">
              {w.trade_offs.length > 0 && (
                <div>
                  <span className="font-bold text-slate-800">Trade-offs:</span>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {w.trade_offs.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
              {w.assumptions.length > 0 && (
                <div>
                  <span className="font-bold text-slate-800">Calculation Assumptions:</span>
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

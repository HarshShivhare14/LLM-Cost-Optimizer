"use client";

import Link from "next/link";
import React, { useState } from "react";
import { saveReportAndLead } from "@/lib/api";
import type { OptimizationResponse, SaveReportResponse } from "@/lib/types";

interface Props {
  optimization: OptimizationResponse;
}

export function LeadCaptureCard({ optimization }: Props) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<SaveReportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await saveReportAndLead({
        optimization,
        email: email.trim() || undefined,
        company_name: companyName.trim() || undefined,
        role: role.trim() || undefined,
        monthly_spend_band: spendBand || undefined,
      });
      setSaved(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save report.");
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!saved) return;
    const fullUrl = `${window.location.origin}${saved.share_path}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const inputClass =
    "mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/70 p-2.5 text-sm text-slate-900 transition-all focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">Save &amp; Share This Report</h2>
      <p className="mt-1 text-sm text-slate-600">
        Generate a permanent public link (<code>/report/id</code>) and optionally receive the report
        by email. Your email, company name, and role are stored privately and never shown on public
        report links.
      </p>

      {!saved ? (
        <form onSubmit={handleSave} className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="lead-email" className="text-xs font-semibold text-slate-600">
              Work Email (required to email report link)
            </label>
            <input
              id="lead-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="lead-company" className="text-xs font-semibold text-slate-600">
              Company Name (optional)
            </label>
            <input
              id="lead-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme AI"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="lead-role" className="text-xs font-semibold text-slate-600">
              Role (optional)
            </label>
            <input
              id="lead-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="VP Engineering / ML Lead"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="lead-spend" className="text-xs font-semibold text-slate-600">
              Monthly LLM Spend Band (optional)
            </label>
            <select
              id="lead-spend"
              value={spendBand}
              onChange={(e) => setSpendBand(e.target.value)}
              className={inputClass}
            >
              <option value="">Prefer not to say</option>
              <option value="under_1k">Under $1,000 / mo</option>
              <option value="1k_10k">$1,000 – $10,000 / mo</option>
              <option value="10k_50k">$10,000 – $50,000 / mo</option>
              <option value="over_50k">$50,000+ / mo</option>
            </select>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 md:col-span-2">
              {error}
            </div>
          )}

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/20 active:translate-y-0 disabled:opacity-50"
            >
              {saving ? "Saving Report..." : "Save Report & Email Link"}
            </button>
          </div>
        </form>
      ) : (
        <div className="animate-fade-in-up mt-5 space-y-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4">
          <p className="text-sm font-bold text-slate-900">
            Report saved! Public ID: <code className="rounded bg-white px-1.5 py-0.5">{saved.report_id}</code>
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={saved.share_path}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-indigo-500"
            >
              Open Public Report →
            </Link>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              {copied ? "Copied!" : "Copy Shareable URL"}
            </button>
          </div>

          {saved.email_sent ? (
            <p className="text-xs font-medium text-teal-800">
              Email confirmed sent via Resend with your report link.
            </p>
          ) : (
            <p className="text-xs font-medium text-amber-800">
              Report saved, but email was not sent ({saved.email_status}):{" "}
              {saved.email_error ?? "No confirmation from email provider."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

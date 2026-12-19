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

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
      <h2 className="text-lg font-semibold text-white">Save &amp; Share This Report</h2>
      <p className="mt-1 text-sm text-slate-400">
        Generate a permanent public link (<code>/report/id</code>) and optionally receive the report
        by email. Your email, company name, and role are stored privately and never shown on public
        report links.
      </p>

      {!saved ? (
        <form onSubmit={handleSave} className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="lead-email" className="text-xs text-slate-400">
              Work Email (required to email report link)
            </label>
            <input
              id="lead-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="lead-company" className="text-xs text-slate-400">
              Company Name (optional)
            </label>
            <input
              id="lead-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme AI"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="lead-role" className="text-xs text-slate-400">
              Role (optional)
            </label>
            <input
              id="lead-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="VP Engineering / ML Lead"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="lead-spend" className="text-xs text-slate-400">
              Monthly LLM Spend Band (optional)
            </label>
            <select
              id="lead-spend"
              value={spendBand}
              onChange={(e) => setSpendBand(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm text-white"
            >
              <option value="">Prefer not to say</option>
              <option value="under_1k">Under $1,000 / mo</option>
              <option value="1k_10k">$1,000 – $10,000 / mo</option>
              <option value="10k_50k">$10,000 – $50,000 / mo</option>
              <option value="over_50k">$50,000+ / mo</option>
            </select>
          </div>

          {error && (
            <div className="md:col-span-2 rounded border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {saving ? "Saving Report..." : "Save Report & Email Link"}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-5 space-y-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">
          <p className="text-sm font-semibold text-white">
            Report saved! Public ID: <code>{saved.report_id}</code>
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={saved.share_path}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-emerald-300 hover:bg-slate-800"
            >
              Open Public Report →
            </Link>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              {copied ? "Copied!" : "Copy Shareable URL"}
            </button>
          </div>

          {saved.email_sent ? (
            <p className="text-xs text-emerald-300">
              Email confirmed sent via Resend with your report link.
            </p>
          ) : (
            <p className="text-xs text-amber-300">
              Report saved, but email was not sent ({saved.email_status}):{" "}
              {saved.email_error ?? "No confirmation from email provider."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

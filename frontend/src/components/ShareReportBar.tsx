"use client";

import React, { useState } from "react";

interface Props {
  reportId: string;
  monthlySavings: number;
}

export function ShareReportBar({ reportId, monthlySavings }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareX = () => {
    const text = encodeURIComponent(
      `We uncovered $${monthlySavings.toLocaleString("en-US", { maximumFractionDigits: 2 })}/mo in LLM cost savings using deterministic routing & caching analysis.`
    );
    const url = encodeURIComponent(window.location.href);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, "_blank", "noopener");
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-sm">
        Report ID: <code className="font-semibold text-slate-900">{reportId}</code>
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
      >
        {copied ? "Copied Link!" : "Copy Report URL"}
      </button>
      <button
        type="button"
        onClick={handleShareX}
        className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-slate-800"
      >
        Share on X
      </button>
    </div>
  );
}

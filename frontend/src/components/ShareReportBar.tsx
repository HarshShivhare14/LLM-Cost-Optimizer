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
      <span className="rounded bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
        Report ID: <code>{reportId}</code>
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
      >
        {copied ? "Copied Link!" : "Copy Report URL"}
      </button>
      <button
        type="button"
        onClick={handleShareX}
        className="rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
      >
        Share on X
      </button>
    </div>
  );
}

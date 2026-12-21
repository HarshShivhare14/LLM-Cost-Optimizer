import type { Metadata } from "next";
import Link from "next/link";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { ShareReportBar } from "@/components/ShareReportBar";
import { fetchPublicReport } from "@/lib/api";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const report = await fetchPublicReport(id);
    const savings = report.optimization.monthly_savings.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    });
    const title = `LLM Cost Report (${savings}/mo savings) — LLM Cost Optimizer`;
    const description = `Projected ${report.optimization.savings_pct.toFixed(1)}% monthly LLM cost reduction across ${report.optimization.workloads.length} workload(s).`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    };
  } catch {
    return {
      title: "Public Report — LLM Cost Optimizer",
      description: "Shareable deterministic LLM cost optimization report.",
    };
  }
}

export default async function PublicReportPage({ params }: PageProps) {
  const { id } = await params;

  let report = null;
  let errorMsg: string | null = null;
  try {
    report = await fetchPublicReport(id);
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : "Report could not be loaded.";
  }

  if (!report) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-20 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Report Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            {errorMsg ?? "This report link may be invalid or expired."}
          </p>
          <Link
            href="/optimize"
            className="mt-6 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-500"
          >
            Run Your Own Analysis →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="animate-fade-in-up mx-auto max-w-6xl space-y-8 px-6 py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
            Public Shareable Report · Private Lead Info Hidden
          </span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            LLM Cost Optimization Report
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Generated {new Date(report.created_at).toLocaleString("en-US")}
          </p>
        </div>

        <ShareReportBar
          reportId={report.report_id}
          monthlySavings={report.optimization.monthly_savings}
        />
      </header>

      <ResultsDashboard data={report.optimization} isPublicReport />
    </main>
  );
}

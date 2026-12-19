import { ImageResponse } from "next/og";
import { fetchPublicReport } from "@/lib/api";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let monthlySavings = "$0.00";
  let annualSavings = "$0.00";
  let savingsPct = "0.0%";
  let workloadCount = 0;

  try {
    const report = await fetchPublicReport(id);
    monthlySavings = report.optimization.monthly_savings.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
    annualSavings = report.optimization.annual_savings.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
    savingsPct = `${report.optimization.savings_pct.toFixed(1)}%`;
    workloadCount = report.optimization.workloads.length;
  } catch {
    // Render fallback OG card
  }

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#020617",
          color: "#f8fafc",
          padding: "64px",
        }}
      >
        <div style={{ fontSize: 28, color: "#34d399", fontWeight: 600 }}>
          LLM Cost Optimizer · Shareable FinOps Report
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: 72, fontWeight: 800, color: "#ffffff" }}>
            {monthlySavings}/mo Saved ({savingsPct})
          </div>
          <div style={{ fontSize: 32, color: "#94a3b8" }}>
            {annualSavings}/yr projected across {workloadCount} AI workload(s)
          </div>
        </div>
        <div style={{ fontSize: 22, color: "#64748b" }}>
          Deterministic 5-step optimization · No double-counting
        </div>
      </div>
    ),
    { ...size }
  );
}

import type {
  AIIntakeResponse,
  CatalogModel,
  OptimizationResponse,
  PublicReportResponse,
  SaveReportRequest,
  SaveReportResponse,
  WorkloadLine,
} from "./types";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function fetchCatalogModels(search?: string): Promise<CatalogModel[]> {
  const url = new URL(`${API_BASE}/api/models`);
  if (search?.trim()) {
    url.searchParams.set("search", search.trim());
  }
  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Failed to fetch models (${res.status})`);
  }
  const data = await res.json();
  return data.models as CatalogModel[];
}

export async function parsePlainEnglishIntake(description: string): Promise<AIIntakeResponse> {
  const res = await fetch(`${API_BASE}/api/intake/parse`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
  });
  if (!res.ok) {
    return {
      status: "fallback_to_manual",
      requires_user_confirmation: true,
      workloads: [],
      missing_fields_by_workload: [],
      fallback_reason: `AI intake request failed (${res.status}). Switched to manual entry.`,
      remaining_daily_budget_usd: 0,
    };
  }
  return (await res.json()) as AIIntakeResponse;
}

export async function validateWorkloadLines(
  lines: WorkloadLine[]
): Promise<{ valid: boolean; count: number; total_monthly_requests: number }> {
  const res = await fetch(`${API_BASE}/api/workloads/validate-lines`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lines),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? `Validation failed (${res.status})`);
  }
  return res.json();
}

export async function runOptimization(lines: WorkloadLine[]): Promise<OptimizationResponse> {
  const res = await fetch(`${API_BASE}/api/optimize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lines),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? `Optimization failed (${res.status})`);
  }
  return (await res.json()) as OptimizationResponse;
}

export async function saveReportAndLead(
  payload: SaveReportRequest
): Promise<SaveReportResponse> {
  const res = await fetch(`${API_BASE}/api/reports`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? `Failed to save report (${res.status})`);
  }
  return (await res.json()) as SaveReportResponse;
}

export async function fetchPublicReport(reportId: string): Promise<PublicReportResponse> {
  const res = await fetch(`${API_BASE}/api/reports/${encodeURIComponent(reportId)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(res.status === 404 ? "Report not found." : `Failed to load report (${res.status})`);
  }
  return (await res.json()) as PublicReportResponse;
}

export async function subscribePriceDrop(payload: {
  email: string;
  company_name?: string;
  monthly_spend_band?: string;
}): Promise<{ subscribed: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/leads/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? `Subscription failed (${res.status})`);
  }
  return res.json();
}

export type QualityTier = "premium" | "standard" | "economy";

export type TaskType =
  | "chat"
  | "classification"
  | "summarization"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export type FieldProvenance = "user_provided" | "inferred" | "missing";

export interface CatalogModel {
  provider: string;
  model_id: string;
  display_name: string;
  tier_role: string;
  quality_tier: QualityTier;
  input_price_per_1m: number;
  output_price_per_1m: number;
  cached_input_price_per_1m: number | null;
  batch_input_price_per_1m: number | null;
  batch_output_price_per_1m: number | null;
  context_window: number;
  pricing_url: string;
  last_verified: string;
  task_tiers: Record<string, QualityTier>;
}

export interface WorkloadLine {
  id: string;
  workload_name: string;
  provider: string;
  model_id: string;
  monthly_requests: number;
  avg_input_tokens: number;
  avg_output_tokens: number;
  task_type: TaskType;
  quality_requirement: QualityRequirement;
  repeated_prefix_pct: number;
  batch_eligible_pct: number;
  provenance?: Record<string, FieldProvenance>;
}

export interface AIExtractedWorkload {
  workload_name: string | null;
  provider: string | null;
  model_id: string | null;
  monthly_requests: number | null;
  avg_input_tokens: number | null;
  avg_output_tokens: number | null;
  task_type: TaskType | null;
  quality_requirement: QualityRequirement | null;
  repeated_prefix_pct: number | null;
  batch_eligible_pct: number | null;
  field_provenance: Record<string, FieldProvenance>;
  notes: string | null;
}

export interface AIIntakeResponse {
  status: "extracted" | "fallback_to_manual";
  requires_user_confirmation: boolean;
  workloads: AIExtractedWorkload[];
  missing_fields_by_workload: string[][];
  fallback_reason: string | null;
  remaining_daily_budget_usd: number;
}

export interface LeverBreakdown {
  model_downgrade_usd: number;
  prompt_caching_usd: number;
  batch_processing_usd: number;
  smart_routing_usd: number;
  committed_capacity_usd: number;
}

export interface ModelAlternative {
  provider: string;
  model_id: string;
  display_name: string;
  quality_tier: QualityTier;
  input_price_per_1m: number;
  output_price_per_1m: number;
  projected_monthly_cost: number;
  monthly_savings_vs_current: number;
}

export interface WorkloadOptimizationResult {
  workload_name: string;
  monthly_requests: number;
  monthly_input_tokens: number;
  monthly_output_tokens: number;
  current_model: CatalogModel;
  recommended_model: CatalogModel;
  recommendation_reason: string;
  top_alternatives: ModelAlternative[];
  current_monthly_cost: number;
  optimized_monthly_cost: number;
  monthly_savings: number;
  annual_savings: number;
  savings_pct: number;
  savings_by_lever: LeverBreakdown;
  trade_offs: string[];
  assumptions: string[];
}

export interface OptimizationResponse {
  current_monthly_spend: number;
  optimized_monthly_spend: number;
  monthly_savings: number;
  annual_savings: number;
  savings_pct: number;
  savings_by_lever: LeverBreakdown;
  workloads: WorkloadOptimizationResult[];
}

export interface SaveReportRequest {
  optimization: OptimizationResponse;
  email?: string;
  company_name?: string;
  role?: string;
  monthly_spend_band?: string;
}

export interface SaveReportResponse {
  report_id: string;
  share_path: string;
  share_url: string;
  created_at: string;
  lead_saved: boolean;
  email_sent: boolean;
  email_status: "sent" | "not_configured" | "failed" | "not_requested";
  email_error?: string | null;
}

export interface PublicReportResponse {
  report_id: string;
  created_at: string;
  optimization: OptimizationResponse;
}

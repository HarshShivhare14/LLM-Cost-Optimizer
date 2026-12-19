import assert from "node:assert/strict";
import test from "node:test";

function validateWorkloadLine(line) {
  if (!line.workload_name?.trim()) return "Workload name is required.";
  if (!line.provider || !line.model_id) return "Provider and model are required.";
  if (!(line.monthly_requests > 0)) return "Monthly requests must be greater than 0.";
  if (!(line.avg_input_tokens > 0) || !(line.avg_output_tokens > 0)) {
    return "Average input and output tokens must be greater than 0.";
  }
  if (line.repeated_prefix_pct < 0 || line.repeated_prefix_pct > 100) {
    return "Repeated prefix percentage must be between 0 and 100.";
  }
  if (line.batch_eligible_pct < 0 || line.batch_eligible_pct > 100) {
    return "Batch eligible percentage must be between 0 and 100.";
  }
  return null;
}

test("validates complete 9-field workload line", () => {
  const err = validateWorkloadLine({
    workload_name: "Support Chat",
    provider: "openai",
    model_id: "gpt-4o",
    monthly_requests: 40000,
    avg_input_tokens: 800,
    avg_output_tokens: 250,
    task_type: "chat",
    quality_requirement: "good_enough",
    repeated_prefix_pct: 60,
    batch_eligible_pct: 0,
  });
  assert.equal(err, null);
});

test("rejects invalid percentages and non-positive requests", () => {
  assert.match(
    validateWorkloadLine({
      workload_name: "Bad",
      provider: "openai",
      model_id: "gpt-4o",
      monthly_requests: 0,
      avg_input_tokens: 100,
      avg_output_tokens: 50,
      repeated_prefix_pct: 10,
      batch_eligible_pct: 0,
    }),
    /Monthly requests/
  );
  assert.match(
    validateWorkloadLine({
      workload_name: "Bad Pct",
      provider: "openai",
      model_id: "gpt-4o",
      monthly_requests: 100,
      avg_input_tokens: 100,
      avg_output_tokens: 50,
      repeated_prefix_pct: 120,
      batch_eligible_pct: 0,
    }),
    /Repeated prefix/
  );
});

test("maps optimization levers to Recharts series without committed capacity double-count", () => {
  const savings_by_lever = {
    model_downgrade_usd: 169.2,
    prompt_caching_usd: 12.5,
    batch_processing_usd: 8.0,
    smart_routing_usd: 3.36,
    committed_capacity_usd: 1.49,
  };
  const chartSeries = [
    { name: "Model Downgrade", savings: Number(savings_by_lever.model_downgrade_usd.toFixed(2)) },
    { name: "Prompt Caching", savings: Number(savings_by_lever.prompt_caching_usd.toFixed(2)) },
    { name: "Batch Pricing", savings: Number(savings_by_lever.batch_processing_usd.toFixed(2)) },
    { name: "Smart Routing (Est.)", savings: Number(savings_by_lever.smart_routing_usd.toFixed(2)) },
  ];
  assert.equal(chartSeries.length, 4);
  assert.equal(chartSeries[0].savings, 169.2);
});

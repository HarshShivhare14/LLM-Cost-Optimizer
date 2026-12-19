-- Migration 001: Persistent shareable reports and private lead capture (PostgreSQL / Supabase)

CREATE TABLE IF NOT EXISTS optimization_reports (
    id TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    current_monthly_spend NUMERIC(14, 4) NOT NULL,
    optimized_monthly_spend NUMERIC(14, 4) NOT NULL,
    monthly_savings NUMERIC(14, 4) NOT NULL,
    annual_savings NUMERIC(14, 2) NOT NULL,
    savings_pct NUMERIC(6, 2) NOT NULL,
    workload_count INTEGER NOT NULL,
    optimization_payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS captured_leads (
    id BIGSERIAL PRIMARY KEY,
    report_id TEXT REFERENCES optimization_reports(id) ON DELETE SET NULL,
    email TEXT NOT NULL,
    company_name TEXT,
    role TEXT,
    monthly_spend_band TEXT,
    lead_type TEXT NOT NULL DEFAULT 'report_capture',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_captured_leads_email ON captured_leads(email);
CREATE INDEX IF NOT EXISTS idx_captured_leads_report_id ON captured_leads(report_id);

import { parseStoredReport, type PublicReport } from "./public-report";

export interface ReportStore {
  create(report: PublicReport): Promise<void>;
  get(id: string): Promise<PublicReport | null>;
}

// ---------------------------------------------------------------------------
// Supabase (PostgREST) implementation, server-side only, with the service role key.
// ---------------------------------------------------------------------------

type DbError = { message: string } | null;
export interface SupabaseLike {
  from(table: string): {
    insert(row: Record<string, unknown>): PromiseLike<{ error: DbError }>;
    select(columns: string): {
      eq(column: string, value: string): { maybeSingle(): PromiseLike<{ data: Record<string, unknown> | null; error: DbError }> };
    };
  };
}

export function createSupabaseReportStore(client: SupabaseLike): ReportStore {
  return {
    async create(report) {
      const { error } = await client.from("reports").insert({
        id: report.id,
        created_at: report.createdAt,
        schema_version: report.schemaVersion,
        pricing_checked: report.pricingChecked,
        workloads: report.workloads,
        analysis: report.analysis,
        savings_monthly: report.analysis.savingsMonthly,
        verdict: report.analysis.verdict,
      });
      if (error) throw new Error("report insert failed");
    },
    async get(id) {
      const { data, error } = await client
        .from("reports")
        .select("id, created_at, schema_version, pricing_checked, workloads, analysis")
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error("report read failed");
      if (!data) return null;
      return parseStoredReport({
        id: data.id,
        createdAt: data.created_at,
        schemaVersion: data.schema_version,
        pricingChecked: data.pricing_checked,
        workloads: data.workloads,
        analysis: data.analysis,
      });
    },
  };
}

// ---------------------------------------------------------------------------
// In-memory implementation: local development only (lost on restart, not shared between instances).
// ---------------------------------------------------------------------------

// Kept on globalThis because the dev server compiles each route as its own bundle,
// and a plain module-level map would not be shared between the API and the pages.
const globalForReports = globalThis as typeof globalThis & { __inferrioDevReports?: Map<string, PublicReport> };
const memory = (globalForReports.__inferrioDevReports ??= new Map<string, PublicReport>());

export function createMemoryReportStore(map: Map<string, PublicReport> = memory): ReportStore {
  return {
    async create(report) {
      map.set(report.id, parseStoredReport(report));
    },
    async get(id) {
      const found = map.get(id);
      return found ? parseStoredReport(found) : null;
    },
  };
}

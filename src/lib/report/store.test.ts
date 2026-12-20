import { describe, expect, it } from "vitest";
import { analyzeWorkloads } from "@/lib/engine/analyze";
import { PRICING_CHECKED } from "@/lib/engine/pricing";
import { createDraft, type ValidWorkloadLine } from "@/lib/workload/schema";
import { createMemoryRateLimiter, createSupabaseRateLimiter } from "./limiter";
import { REPORT_SCHEMA_VERSION, toPublicAnalysis, toPublicWorkloads, type PublicReport } from "./public-report";
import { createMemoryReportStore, createSupabaseReportStore, type SupabaseLike } from "./store";

const lines = [{ ...createDraft("x"), modelId: "openai-gpt-6-3-astra", requestsPerMonth: 1000, avgInputTokens: 2000, avgOutputTokens: 300 }] as ValidWorkloadLine[];
const report: PublicReport = {
  id: "AAAAAAAAAAAAAAAA",
  createdAt: "2026-12-20T10:00:00.000Z",
  schemaVersion: REPORT_SCHEMA_VERSION,
  pricingChecked: PRICING_CHECKED,
  workloads: toPublicWorkloads(lines),
  analysis: toPublicAnalysis(analyzeWorkloads(lines)),
};

function fakeSupabase() {
  const rows: Record<string, unknown>[] = [];
  const state = { insertError: false, selectError: false };
  const client: SupabaseLike = {
    from: () => ({
      insert: async (row) => {
        if (state.insertError) return { error: { message: "boom" } };
        rows.push(row);
        return { error: null };
      },
      select: () => ({
        eq: (_col, value) => ({
          maybeSingle: async () =>
            state.selectError ? { data: null, error: { message: "boom" } } : { data: rows.find((r) => r.id === value) ?? null, error: null },
        }),
      }),
    }),
  };
  return { client, rows, state };
}

describe("report stores", () => {
  it("round-trips a report through the in-memory store and returns null for unknown ids", async () => {
    const store = createMemoryReportStore(new Map());
    await store.create(report);
    expect((await store.get(report.id))?.analysis.savingsMonthly).toBeCloseTo(report.analysis.savingsMonthly, 9);
    expect(await store.get("BBBBBBBBBBBBBBBB")).toBeNull();
  });

  it("writes only the allowlisted columns to Supabase and reads them back through the allowlist", async () => {
    const { client, rows } = fakeSupabase();
    const store = createSupabaseReportStore(client);
    await store.create(report);
    expect(Object.keys(rows[0]!).sort()).toEqual(["analysis", "created_at", "id", "pricing_checked", "savings_monthly", "schema_version", "verdict", "workloads"]);
    const back = await store.get(report.id);
    expect(back?.id).toBe(report.id);
    expect(back?.analysis.verdict).toBe(report.analysis.verdict);
    expect(await store.get("BBBBBBBBBBBBBBBB")).toBeNull();
  });

  it("throws on database errors instead of pretending a report exists or was saved", async () => {
    const { client, state } = fakeSupabase();
    const store = createSupabaseReportStore(client);
    state.insertError = true;
    await expect(store.create(report)).rejects.toThrow();
    state.insertError = false;
    await store.create(report);
    state.selectError = true;
    await expect(store.get(report.id)).rejects.toThrow();
  });

  it("refuses to return a stored row that no longer matches the allowlist", async () => {
    const { client, rows } = fakeSupabase();
    rows.push({ id: report.id, created_at: report.createdAt, schema_version: 1, pricing_checked: PRICING_CHECKED, workloads: [{ ...report.workloads[0], email: "a@b.co" }], analysis: report.analysis });
    await expect(createSupabaseReportStore(client).get(report.id)).rejects.toThrow();
  });
});

describe("rate limiters", () => {
  it("maps the Postgres function's answer and fails when it cannot be read", async () => {
    const answer = (data: unknown, error: { message: string } | null = null) => createSupabaseRateLimiter({ rpc: async () => ({ data, error }) });
    expect(await answer([{ allowed: true, retry_after: 3 }]).check("b", "ip", 5, 60)).toEqual({ ok: true });
    expect(await answer([{ allowed: false, retry_after: 42 }]).check("b", "ip", 5, 60)).toEqual({ ok: false, retryAfterSec: 42 });
    await expect(answer(null, { message: "down" }).check("b", "ip", 5, 60)).rejects.toThrow();
    await expect(answer([]).check("b", "ip", 5, 60)).rejects.toThrow();
  });

  it("counts per bucket and per IP in the in-memory limiter, and frees requests after the window", async () => {
    let t = 0;
    const limiter = createMemoryRateLimiter(() => t, new Map());
    expect((await limiter.check("b", "a", 2, 60)).ok).toBe(true);
    expect((await limiter.check("b", "a", 2, 60)).ok).toBe(true);
    expect(await limiter.check("b", "a", 2, 60)).toMatchObject({ ok: false });
    expect((await limiter.check("other", "a", 2, 60)).ok).toBe(true);
    expect((await limiter.check("b", "z", 2, 60)).ok).toBe(true);
    t = 61_000;
    expect((await limiter.check("b", "a", 2, 60)).ok).toBe(true);
  });
});

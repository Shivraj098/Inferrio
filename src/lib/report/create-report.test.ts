import { describe, expect, it, vi } from "vitest";
import { createMemoryRateLimiter, type RateLimiter } from "./limiter";
import { MAX_REPORT_BODY_CHARS, REPORTS_PER_HOUR, handleCreateReport, type CreateReportDeps } from "./create-report";
import type { PublicReport } from "./public-report";
import { createMemoryReportStore } from "./store";

const workload = (o: Record<string, unknown> = {}) => ({
  provider: "openai",
  modelId: "openai-gpt-6-3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 400,
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixPct: 50,
  batchEligiblePct: 0,
  name: "Acme Corp bot",
  id: "client-1",
  ...o,
});

function deps(over: Partial<CreateReportDeps> = {}): CreateReportDeps & { map: Map<string, PublicReport> } {
  const map = new Map<string, PublicReport>();
  return { store: createMemoryReportStore(map), limiter: createMemoryRateLimiter(() => Date.now(), new Map()), ipHash: "iphash", siteUrl: "https://inferrio.example", newId: () => "AAAAAAAAAAAAAAAA", map, ...over };
}

describe("creating a shared report", () => {
  it("saves a public-safe report and returns its link, recomputing everything on the server", async () => {
    const d = deps();
    const body = JSON.stringify({ lines: [workload()], analysis: { savingsMonthly: 999999 }, email: "a@b.co" });
    const result = await handleCreateReport(body, d);
    expect(result.status).toBe(201);
    expect(result.body).toEqual({ ok: true, id: "AAAAAAAAAAAAAAAA", url: "https://inferrio.example/r/AAAAAAAAAAAAAAAA" });
    const saved = d.map.get("AAAAAAAAAAAAAAAA")!;
    const stored = JSON.stringify(saved);
    for (const leaked of ["Acme", "a@b.co", "client-1"]) expect(stored).not.toContain(leaked);
    // The browser claimed a huge saving; the server's own calculation is what was stored.
    expect(saved.analysis.savingsMonthly).not.toBe(999999);
    expect(saved.analysis.savingsMonthly).toBeLessThanOrEqual(saved.analysis.baselineMonthly);
  });

  it("rejects unreadable, empty, oversized and invalid input without touching the store", async () => {
    const store = { create: vi.fn(), get: vi.fn() };
    const d = deps({ store });
    const bad = [
      "not json",
      JSON.stringify({}),
      JSON.stringify({ lines: [] }),
      JSON.stringify({ lines: Array.from({ length: 13 }, () => workload()) }),
      JSON.stringify({ lines: [workload({ requestsPerMonth: -1 })] }),
      JSON.stringify({ lines: [workload({ modelId: "fake-model" })] }),
      JSON.stringify({ lines: ["nope"] }),
      "x".repeat(MAX_REPORT_BODY_CHARS + 1),
    ];
    for (const body of bad) expect((await handleCreateReport(body, d)).status, body.slice(0, 30)).toBe(400);
    expect(store.create).not.toHaveBeenCalled();
  });

  it("rate limits per IP and tells the user when to retry", async () => {
    const d = deps({ newId: undefined });
    const body = JSON.stringify({ lines: [workload()] });
    for (let i = 0; i < REPORTS_PER_HOUR; i++) expect((await handleCreateReport(body, d)).status).toBe(201);
    const blocked = await handleCreateReport(body, d);
    expect(blocked.status).toBe(429);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect((await handleCreateReport(body, { ...d, ipHash: "someone-else" })).status).toBe(201);
  });

  it("fails closed when sharing is not configured, the limiter breaks or the store fails", async () => {
    const body = JSON.stringify({ lines: [workload()] });
    expect((await handleCreateReport(body, deps({ store: null }))).status).toBe(503);
    expect((await handleCreateReport(body, deps({ limiter: null }))).status).toBe(503);
    const broken: RateLimiter = { check: async () => { throw new Error("db down"); } };
    const store = { create: vi.fn(), get: vi.fn() };
    expect((await handleCreateReport(body, deps({ limiter: broken, store }))).status).toBe(503);
    expect(store.create).not.toHaveBeenCalled();
    const failing = { create: async () => { throw new Error("insert failed"); }, get: vi.fn() };
    expect((await handleCreateReport(body, deps({ store: failing }))).status).toBe(503);
  });
});

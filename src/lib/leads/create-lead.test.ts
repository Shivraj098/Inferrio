import { describe, expect, it, vi } from "vitest";
import { analyzeWorkloads } from "@/lib/engine/analyze";
import { PRICING_CHECKED } from "@/lib/engine/pricing";
import type { Mailer } from "@/lib/email/mailer";
import { createMemoryRateLimiter, type RateLimiter } from "@/lib/report/limiter";
import { REPORT_SCHEMA_VERSION, toPublicAnalysis, toPublicWorkloads, type PublicReport } from "@/lib/report/public-report";
import { createMemoryReportStore } from "@/lib/report/store";
import { createDraft, type ValidWorkloadLine } from "@/lib/workload/schema";
import { LEADS_PER_HOUR, MAX_LEAD_BODY_CHARS, handleCreateLead, type CreateLeadDeps } from "./create-lead";
import { createMemoryLeadStore, type LeadStore } from "./store";

const lines = [{ ...createDraft("x"), modelId: "openai-gpt-6-3-astra", requestsPerMonth: 40_000, avgInputTokens: 3000, avgOutputTokens: 400 }] as ValidWorkloadLine[];
const REPORT_ID = "AAAAAAAAAAAAAAAA";
const report: PublicReport = { id: REPORT_ID, createdAt: "2026-12-21T09:00:00.000Z", schemaVersion: REPORT_SCHEMA_VERSION, pricingChecked: PRICING_CHECKED, workloads: toPublicWorkloads(lines), analysis: toPublicAnalysis(analyzeWorkloads(lines)) };

async function setup(over: Partial<CreateLeadDeps> = {}) {
  const reports = createMemoryReportStore(new Map());
  await reports.create(report);
  const sent: Parameters<Mailer["send"]>[0][] = [];
  const mailer: Mailer = { send: async (m) => void sent.push(m) };
  const leads = createMemoryLeadStore([]);
  const deps: CreateLeadDeps = { reports, leads, limiter: createMemoryRateLimiter(() => Date.now(), new Map()), mailer, ipHash: "ip", siteUrl: "https://inferrio.example", ...over };
  return { deps, sent, leads };
}
const body = (o: Record<string, unknown> = {}) => JSON.stringify({ kind: "save_report", reportId: REPORT_ID, email: "dev@example.com", company: "Acme", spendBand: "5k_25k", ...o });

describe("capturing a lead", () => {
  it("stores the lead, emails the report link, and says an email went out", async () => {
    const { deps, sent, leads } = await setup();
    const result = await handleCreateLead(body(), deps);
    expect(result.status).toBe(201);
    expect(result.body).toEqual({ ok: true, emailed: true, reportUrl: `https://inferrio.example/r/${REPORT_ID}` });
    expect(leads.all()).toEqual([{ kind: "save_report", reportId: REPORT_ID, email: "dev@example.com", company: "Acme", spendBand: "5k_25k", role: undefined }]);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toBe("dev@example.com");
    expect(sent[0]!.text).toContain(`https://inferrio.example/r/${REPORT_ID}`);
  });

  it("silently ignores honeypot submissions: nothing is stored or sent, and the bot is told it worked", async () => {
    const { deps, sent, leads } = await setup();
    const result = await handleCreateLead(body({ website: "http://spam.example" }), deps);
    expect(result.status).toBe(200);
    expect(leads.all()).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("keeps the lead and reports honestly when the email provider fails or is not configured", async () => {
    const failing: Mailer = { send: async () => { throw new Error("provider down"); } };
    const a = await setup({ mailer: failing });
    expect((await handleCreateLead(body(), a.deps)).body).toMatchObject({ ok: true, emailed: false });
    expect(a.leads.all()).toHaveLength(1);
    const b = await setup({ mailer: null });
    expect((await handleCreateLead(body(), b.deps)).body).toMatchObject({ ok: true, emailed: false });
    expect(b.leads.all()).toHaveLength(1);
  });

  it("rejects bad input, oversized bodies and reports that do not exist, without storing anything", async () => {
    const { deps, leads } = await setup();
    expect((await handleCreateLead("not json", deps)).status).toBe(400);
    const badEmail = await handleCreateLead(body({ email: "nope" }), deps);
    expect(badEmail.status).toBe(400);
    expect(badEmail.body).toMatchObject({ code: "invalid_email" });
    expect((await handleCreateLead("x".repeat(MAX_LEAD_BODY_CHARS + 1), deps)).status).toBe(400);
    expect((await handleCreateLead(body({ reportId: "BBBBBBBBBBBBBBBB" }), deps)).status).toBe(404);
    expect(leads.all()).toHaveLength(0);
  });

  it("rate limits per IP and tells the user when to retry", async () => {
    const { deps } = await setup();
    for (let i = 0; i < LEADS_PER_HOUR; i++) expect((await handleCreateLead(body({ email: `u${i}@example.com` }), deps)).status).toBe(201);
    const blocked = await handleCreateLead(body({ email: "late@example.com" }), deps);
    expect(blocked.status).toBe(429);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("fails closed when storage, the limiter or the report lookup is unavailable", async () => {
    const down: RateLimiter = { check: async () => { throw new Error("db"); } };
    const noWrite: LeadStore = { create: vi.fn() };
    expect((await handleCreateLead(body(), (await setup({ limiter: down, leads: noWrite })).deps)).status).toBe(503);
    expect(noWrite.create).not.toHaveBeenCalled();
    expect((await handleCreateLead(body(), (await setup({ leads: null })).deps)).status).toBe(503);
    const failingStore: LeadStore = { create: async () => { throw new Error("insert"); } };
    const result = await handleCreateLead(body(), (await setup({ leads: failingStore })).deps);
    expect(result.status).toBe(503);
  });
});

import { describe, expect, it } from "vitest";
import { analyzeWorkloads } from "@/lib/engine/analyze";
import { createDraft, type ValidWorkloadLine } from "@/lib/workload/schema";
import { PRICING_CHECKED } from "@/lib/engine/pricing";
import { REPORT_SCHEMA_VERSION, parseStoredReport, toPublicAnalysis, toPublicWorkloads } from "./public-report";

const line = (o: Partial<ValidWorkloadLine> = {}): ValidWorkloadLine =>
  ({ ...createDraft("client-uuid-1"), name: "Acme Corp internal support bot", modelId: "openai-gpt-6-3-astra", requestsPerMonth: 40_000, avgInputTokens: 3_000, avgOutputTokens: 400, repeatedPrefixPct: 50, ...o }) as ValidWorkloadLine;

function build(lines: ValidWorkloadLine[]) {
  return {
    id: "AAAAAAAAAAAAAAAA",
    createdAt: "2026-12-20T10:00:00.000Z",
    schemaVersion: REPORT_SCHEMA_VERSION,
    pricingChecked: PRICING_CHECKED,
    workloads: toPublicWorkloads(lines),
    analysis: toPublicAnalysis(analyzeWorkloads(lines)),
  };
}

describe("public report allowlist", () => {
  it("never carries a workload name, company name or the browser's line id, anywhere in the stored or rendered data", () => {
    const report = parseStoredReport(build([line(), line({ name: "Globex billing assistant" })]));
    const text = JSON.stringify(report);
    for (const secret of ["Acme", "Globex", "client-uuid-1", "internal support bot"]) expect(text).not.toContain(secret);
    expect(report.analysis.lines.every((l) => l.name === "" && /^line-\d+$/.test(l.lineId))).toBe(true);
  });

  it("rejects stored data that contains any field outside the allowlist, so a leak cannot be added by accident", () => {
    const good = build([line()]);
    const withEmail = { ...good, email: "a@b.co" };
    const withCompany = { ...good, workloads: [{ ...good.workloads[0], company: "Acme" }] };
    const withName = { ...good, analysis: { ...good.analysis, lines: [{ ...good.analysis.lines[0], name: "Acme bot" }] } };
    for (const bad of [withEmail, withCompany, withName]) expect(() => parseStoredReport(bad)).toThrow();
    expect(() => parseStoredReport(good)).not.toThrow();
  });

  it("keeps the models, volumes and savings the public page needs", () => {
    const report = parseStoredReport(build([line()]));
    expect(report.workloads[0]).toMatchObject({ modelId: "openai-gpt-6-3-astra", requestsPerMonth: 40_000, avgInputTokens: 3_000 });
    expect(report.analysis.savingsAnnual).toBeCloseTo(report.analysis.savingsMonthly * 12, 6);
    expect(report.analysis.lines[0]!.alternatives.length).toBeGreaterThan(0);
  });
});

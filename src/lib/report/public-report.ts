import { z } from "zod";
import { PROVIDER_IDS } from "@/lib/catalog/models";
import type { WorkloadAnalysis } from "@/lib/engine/analyze";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type ValidWorkloadLine } from "@/lib/workload/schema";

export const REPORT_SCHEMA_VERSION = 1;
export const MAX_REPORT_LINES = 12;

/**
 * What a shared report may contain. This schema is the allowlist: the public
 * page only ever renders what survives parsing it, so a field added to the
 * private data later cannot reach the public report by accident.
 *
 * Deliberately absent: email, company name, role, spend band and the user's
 * own names for their workloads (a name like "Acme support bot" can identify a company).
 */
const money = z.number().finite();
const contributionsSchema = z.object({ downgrade: money, routing: money, caching: money, batch: money, committed: money }).strict();
const alternativeSchema = z
  .object({
    modelId: z.string().max(80),
    tier: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    inputPerM: money,
    outputPerM: money,
    monthlyCost: money,
    tradeoff: z.string().max(600),
  })
  .strict();
const lineAnalysisSchema = z
  .object({
    lineId: z.string().max(40),
    name: z.literal(""),
    currentModelId: z.string().max(80),
    recommendedModelId: z.string().max(80),
    routedModelId: z.string().max(80).nullable(),
    easyShare: money,
    baseline: money,
    optimized: money,
    savings: money,
    contributions: contributionsSchema,
    alternatives: z.array(alternativeSchema).max(3),
    reason: z.string().max(800),
    notes: z.array(z.string().max(400)).max(6),
  })
  .strict();
export const analysisSchema = z
  .object({
    lines: z.array(lineAnalysisSchema).min(1).max(MAX_REPORT_LINES),
    baselineMonthly: money,
    optimizedMonthly: money,
    savingsMonthly: money,
    savingsAnnual: money,
    contributions: contributionsSchema,
    alreadyEfficient: z.boolean(),
    verdict: z.enum(["high", "mid", "low"]),
  })
  .strict();

export const publicWorkloadSchema = z
  .object({
    provider: z.enum(PROVIDER_IDS),
    modelId: z.string().max(80),
    taskType: z.enum(TASK_TYPES),
    quality: z.enum(QUALITY_REQUIREMENTS),
    requestsPerMonth: z.number().int().positive(),
    avgInputTokens: z.number().int().positive(),
    avgOutputTokens: z.number().int().nonnegative(),
    repeatedPrefixPct: z.number().min(0).max(100),
    batchEligiblePct: z.number().min(0).max(100),
  })
  .strict();
export type PublicWorkload = z.infer<typeof publicWorkloadSchema>;

export const storedReportSchema = z
  .object({
    id: z.string().regex(/^[A-Za-z0-9_-]{16}$/),
    createdAt: z.string().max(40),
    schemaVersion: z.literal(REPORT_SCHEMA_VERSION),
    pricingChecked: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    workloads: z.array(publicWorkloadSchema).min(1).max(MAX_REPORT_LINES),
    analysis: analysisSchema,
  })
  .strict();
export type PublicReport = z.infer<typeof storedReportSchema>;

/** Strips everything that is not on the allowlist from a freshly computed analysis. */
export function toPublicAnalysis(analysis: WorkloadAnalysis): PublicReport["analysis"] {
  return {
    ...analysis,
    lines: analysis.lines.map((line, i) => ({ ...line, lineId: `line-${i + 1}`, name: "" as const })),
  };
}

export function toPublicWorkloads(lines: ValidWorkloadLine[]): PublicWorkload[] {
  return lines.map((l) => ({
    provider: l.provider,
    modelId: l.modelId,
    taskType: l.taskType,
    quality: l.quality,
    requestsPerMonth: l.requestsPerMonth,
    avgInputTokens: l.avgInputTokens,
    avgOutputTokens: l.avgOutputTokens,
    repeatedPrefixPct: l.repeatedPrefixPct,
    batchEligiblePct: l.batchEligiblePct,
  }));
}

/** Parses data read back from storage. Throws if it does not match the allowlist exactly. */
export function parseStoredReport(raw: unknown): PublicReport {
  return storedReportSchema.parse(raw);
}

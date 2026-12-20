import { analyzeWorkloads } from "@/lib/engine/analyze";
import { PRICING_CHECKED } from "@/lib/engine/pricing";
import { workloadLineSchema, type ValidWorkloadLine } from "@/lib/workload/schema";
import { newReportId } from "./id";
import type { RateLimiter } from "./limiter";
import { MAX_REPORT_LINES, REPORT_SCHEMA_VERSION, parseStoredReport, toPublicAnalysis, toPublicWorkloads } from "./public-report";
import type { ReportStore } from "./store";

/** Requests per IP per hour allowed to create a shared report. */
export const REPORTS_PER_HOUR = 10;
export const MAX_REPORT_BODY_CHARS = 20_000;

export interface CreateReportDeps {
  store: ReportStore | null;
  limiter: RateLimiter | null;
  ipHash: string;
  siteUrl: string;
  now?: () => Date;
  newId?: () => string;
}

export interface HandlerResult {
  status: number;
  body: { ok: true; id: string; url: string } | { ok: false; code: string; message: string };
  retryAfterSec?: number;
}

const fail = (status: number, code: string, message: string, retryAfterSec?: number): HandlerResult => ({
  status,
  body: { ok: false, code, message },
  retryAfterSec,
});

/**
 * Creates a shareable report. The server recomputes everything from the
 * workload inputs, so nothing the browser claims about savings is trusted, and
 * it keeps only the fields on the public allowlist.
 */
export async function handleCreateReport(rawBody: string, deps: CreateReportDeps): Promise<HandlerResult> {
  if (!deps.store || !deps.limiter) {
    return fail(503, "sharing_unavailable", "Sharing is switched off right now. Your report is still on this page.");
  }
  if (rawBody.length > MAX_REPORT_BODY_CHARS) return fail(400, "too_large", "That report is too large to share.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return fail(400, "bad_request", "That request could not be read.");
  }
  const rawLines = (parsed as { lines?: unknown } | null)?.lines;
  if (!Array.isArray(rawLines) || rawLines.length === 0 || rawLines.length > MAX_REPORT_LINES) {
    return fail(400, "bad_request", `A shared report needs between 1 and ${MAX_REPORT_LINES} workloads.`);
  }

  const lines: ValidWorkloadLine[] = [];
  for (const [i, raw] of rawLines.entries()) {
    const candidate = typeof raw === "object" && raw !== null ? { ...(raw as object), id: `line-${i + 1}`, name: "" } : null;
    const result = workloadLineSchema.safeParse(candidate);
    if (!result.success) return fail(400, "invalid_workloads", "One of the workloads has missing or invalid values.");
    lines.push(result.data);
  }

  try {
    const decision = await deps.limiter.check("report_create", deps.ipHash, REPORTS_PER_HOUR, 3600);
    if (!decision.ok) {
      return fail(429, "rate_limited", "You've created a lot of links in a short time. Please wait a while and try again.", decision.retryAfterSec);
    }
  } catch {
    // Fail closed: if the limit cannot be checked, do not write.
    return fail(503, "sharing_unavailable", "Sharing is temporarily unavailable. Your report is still on this page.");
  }

  const id = (deps.newId ?? newReportId)();
  const report = parseStoredReport({
    id,
    createdAt: (deps.now ?? (() => new Date()))().toISOString(),
    schemaVersion: REPORT_SCHEMA_VERSION,
    pricingChecked: PRICING_CHECKED,
    workloads: toPublicWorkloads(lines),
    analysis: toPublicAnalysis(analyzeWorkloads(lines)),
  });

  try {
    await deps.store.create(report);
  } catch {
    return fail(503, "sharing_unavailable", "We couldn't save the link. Please try again.");
  }
  return { status: 201, body: { ok: true, id, url: `${deps.siteUrl}/r/${id}` } };
}

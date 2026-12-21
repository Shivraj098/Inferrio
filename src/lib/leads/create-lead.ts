import { describeSavings } from "@/lib/report/view-model";
import { buildLeadEmail } from "@/lib/email/templates";
import { APP_NAME } from "@/lib/brand";
import type { Mailer } from "@/lib/email/mailer";
import type { RateLimiter } from "@/lib/report/limiter";
import type { ReportStore } from "@/lib/report/store";
import { leadInputSchema } from "./schema";
import type { LeadStore } from "./store";

/** Lead submissions allowed per IP per hour. */
export const LEADS_PER_HOUR = 6;
export const MAX_LEAD_BODY_CHARS = 4_000;

export interface CreateLeadDeps {
  reports: ReportStore | null;
  leads: LeadStore | null;
  limiter: RateLimiter | null;
  mailer: Mailer | null;
  ipHash: string;
  siteUrl: string;
}

export interface LeadResult {
  status: number;
  body: { ok: true; emailed: boolean; reportUrl: string } | { ok: false; code: string; message: string };
  retryAfterSec?: number;
}

const fail = (status: number, code: string, message: string, retryAfterSec?: number): LeadResult => ({ status, body: { ok: false, code, message }, retryAfterSec });

/**
 * Stores a lead and emails the report link. The lead is written before the
 * email is attempted, so a failing email provider never loses it, and the
 * answer says plainly whether an email actually went out.
 */
export async function handleCreateLead(rawBody: string, deps: CreateLeadDeps): Promise<LeadResult> {
  if (!deps.reports || !deps.leads || !deps.limiter) {
    return fail(503, "unavailable", "Saving details is switched off right now. Your report is still on this page.");
  }
  if (rawBody.length > MAX_LEAD_BODY_CHARS) return fail(400, "too_large", "That request is too large.");

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return fail(400, "bad_request", "That request could not be read.");
  }
  const parsed = leadInputSchema.safeParse(json);
  if (!parsed.success) {
    const emailProblem = parsed.error.issues.some((i) => i.path[0] === "email");
    return fail(400, emailProblem ? "invalid_email" : "bad_request", emailProblem ? "Please enter a valid email address." : "Some of those details could not be read.");
  }
  const { website, ...lead } = parsed.data;
  const reportUrl = `${deps.siteUrl}/r/${lead.reportId}`;

  // Honeypot: pretend it worked so a bot learns nothing, and store nothing.
  if (website) return { status: 200, body: { ok: true, emailed: false, reportUrl } };

  try {
    const decision = await deps.limiter.check("lead_create", deps.ipHash, LEADS_PER_HOUR, 3600);
    if (!decision.ok) return fail(429, "rate_limited", "That's a lot of submissions in a short time. Please wait a while and try again.", decision.retryAfterSec);
  } catch {
    return fail(503, "unavailable", "Saving details is temporarily unavailable. Your report is still on this page.");
  }

  let report;
  try {
    report = await deps.reports.get(lead.reportId);
  } catch {
    return fail(503, "unavailable", "Saving details is temporarily unavailable. Your report is still on this page.");
  }
  if (!report) return fail(404, "report_not_found", "We couldn't find that report. Please create the link again.");

  try {
    await deps.leads.create(lead);
  } catch {
    return fail(503, "unavailable", "We couldn't save your details. Please try again.");
  }

  let emailed = false;
  if (deps.mailer) {
    const { headline } = describeSavings(report.analysis);
    const content = buildLeadEmail({ kind: lead.kind, reportUrl, headline, pricingChecked: report.pricingChecked, appName: APP_NAME });
    try {
      await deps.mailer.send({ to: lead.email, ...content });
      emailed = true;
    } catch {
      // The lead is already stored; report honestly that no email went out.
      console.error("[leads] email send failed");
    }
  }
  return { status: 201, body: { ok: true, emailed, reportUrl } };
}

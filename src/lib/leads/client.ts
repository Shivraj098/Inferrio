import { z } from "zod";
import type { LeadKind } from "./schema";

const FAILURE = "We couldn't save your details right now. Your report is still on this page.";

export type LeadOutcome = { ok: true; emailed: boolean; reportUrl: string } | { ok: false; message: string };

const successSchema = z.object({ ok: z.literal(true), emailed: z.boolean(), reportUrl: z.string().url() });
const failureSchema = z.object({ ok: z.literal(false), message: z.string() });

export interface LeadFormValues {
  kind: LeadKind;
  reportId: string;
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  website?: string;
}

/** Sends a lead and always returns an outcome with a message fit to show the user. */
export async function submitLead(values: LeadFormValues, options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}): Promise<LeadOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000);
  try {
    const response = await (options.fetchImpl ?? fetch)("/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(values),
      signal: controller.signal,
    });
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return { ok: false, message: FAILURE };
    }
    const ok = successSchema.safeParse(body);
    if (response.ok && ok.success) return { ok: true, emailed: ok.data.emailed, reportUrl: ok.data.reportUrl };
    const failed = failureSchema.safeParse(body);
    return { ok: false, message: failed.success ? failed.data.message : FAILURE };
  } catch {
    return { ok: false, message: FAILURE };
  } finally {
    clearTimeout(timer);
  }
}

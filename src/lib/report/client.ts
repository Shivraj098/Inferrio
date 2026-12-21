import { z } from "zod";
import type { ValidWorkloadLine } from "@/lib/workload/schema";

const FAILURE = "We couldn't create a link right now. Your report is still on this page.";

export type ShareOutcome = { ok: true; id: string; url: string } | { ok: false; message: string };

const successSchema = z.object({ ok: z.literal(true), id: z.string(), url: z.string().url() });
const failureSchema = z.object({ ok: z.literal(false), message: z.string() });

/** Asks the server for a public link. The user's own workload names are never sent. */
export async function requestShare(
  lines: ValidWorkloadLine[],
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<ShareOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000);
  try {
    const response = await (options.fetchImpl ?? fetch)("/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lines: lines.map((l) => ({ ...l, name: "" })) }),
      signal: controller.signal,
    });
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return { ok: false, message: FAILURE };
    }
    const ok = successSchema.safeParse(body);
    if (response.ok && ok.success) return { ok: true, id: ok.data.id, url: ok.data.url };
    const failed = failureSchema.safeParse(body);
    return { ok: false, message: failed.success ? failed.data.message : FAILURE };
  } catch {
    return { ok: false, message: FAILURE };
  } finally {
    clearTimeout(timer);
  }
}

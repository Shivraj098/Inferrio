import { z } from "zod";
import { sanitizeReviewLine, type ReviewLine } from "@/lib/workload/notes";

const GENERIC_FAILURE = "Plain-English intake isn't available right now. Please fill in the form below.";

export type IntakeOutcome =
  | { ok: true; lines: ReviewLine[]; warnings: string[] }
  | { ok: false; code: string; message: string };

const successSchema = z.object({
  ok: z.literal(true),
  lines: z.array(z.unknown()),
  warnings: z.array(z.string()).optional(),
});
const failureSchema = z.object({ ok: z.literal(false), code: z.string(), message: z.string() });

/**
 * Calls the intake endpoint and always returns an outcome, never throws.
 * Anything unexpected (network error, timeout, malformed body) becomes a
 * plain message that points the user back to the manual form.
 */
export async function requestIntake(
  description: string,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<IntakeOutcome> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 30_000);
  try {
    const response = await fetchImpl("/api/intake", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ description }),
      signal: controller.signal,
    });
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return { ok: false, code: "bad_response", message: GENERIC_FAILURE };
    }

    const failure = failureSchema.safeParse(body);
    if (failure.success) return failure.data;

    const success = successSchema.safeParse(body);
    if (!response.ok || !success.success) return { ok: false, code: "bad_response", message: GENERIC_FAILURE };

    const lines = success.data.lines
      .map((raw, i) => sanitizeReviewLine(raw, `intake-${Date.now()}-${i}`))
      .filter((l): l is ReviewLine => l !== null);
    if (lines.length === 0) return { ok: false, code: "bad_response", message: GENERIC_FAILURE };
    return { ok: true, lines, warnings: success.data.warnings ?? [] };
  } catch (err) {
    const aborted = (err as { name?: string } | null)?.name === "AbortError";
    return {
      ok: false,
      code: aborted ? "client_timeout" : "network",
      message: aborted ? "That took too long. Please try again, or fill in the form below." : GENERIC_FAILURE,
    };
  } finally {
    clearTimeout(timer);
  }
}

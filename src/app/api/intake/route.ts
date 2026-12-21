import "server-only";
import { MAX_BODY_CHARS, DEFAULT_GEMINI_MODEL } from "@/lib/intake/config";
import { createGeminiGenerate } from "@/lib/intake/gemini";
import { buildIntakeGuard, getClientIp, hashIp } from "@/lib/intake/guard";
import { getBackend } from "@/lib/report/backend";
import { IntakeError, runIntake } from "@/lib/intake/run-intake";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function respond(body: unknown, status: number, extra?: Record<string, string>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...extra } });
}

function fail(error: IntakeError) {
  const headers = error.retryAfterSec ? { "Retry-After": String(error.retryAfterSec) } : undefined;
  return respond({ ok: false, code: error.code, message: error.message }, error.status, headers);
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new IntakeError("ai_unavailable");

    const body = await request.text();
    if (body.length > MAX_BODY_CHARS) throw new IntakeError("too_long");
    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch {
      throw new IntakeError("bad_request");
    }
    const description = (parsed as { description?: unknown } | null)?.description;

    const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
    const { limiter, ledger } = getBackend();
    const guard = buildIntakeGuard({ limiter, ledger, model });
    const ipHash = hashIp(getClientIp(request.headers), process.env.IP_HASH_SALT ?? "dev-salt");
    const generate = createGeminiGenerate(apiKey, model);

    const result = await runIntake(description, {
      generate,
      admit: async () => {
        const decision = await guard.check(ipHash);
        if (!decision.ok) throw new IntakeError(decision.code, decision.retryAfterSec);
        return { settle: decision.settle };
      },
    });
    return respond({ ok: true, ...result }, 200);
  } catch (err) {
    if (err instanceof IntakeError) {
      console.error(`[intake] refused: ${err.code}`);
      return fail(err);
    }
    // Never log the user's description or the provider payload.
    console.error("[intake] unexpected failure");
    return fail(new IntakeError("provider_error"));
  }
}

import "server-only";
import { getClientIp, hashIp } from "@/lib/intake/guard";
import { handleCreateLead } from "@/lib/leads/create-lead";
import { getBackend } from "@/lib/report/backend";
import { siteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const backend = getBackend();
    const result = await handleCreateLead(await request.text(), {
      reports: backend.store,
      leads: backend.leads,
      limiter: backend.limiter,
      mailer: backend.mailer,
      ipHash: hashIp(getClientIp(request.headers), process.env.IP_HASH_SALT ?? "dev-salt"),
      siteUrl: siteUrl(),
    });
    const headers: Record<string, string> = { "Cache-Control": "no-store" };
    if (result.retryAfterSec) headers["Retry-After"] = String(result.retryAfterSec);
    return Response.json(result.body, { status: result.status, headers });
  } catch {
    // Never log the request: it contains an email address.
    console.error("[leads] unexpected failure");
    return Response.json(
      { ok: false, code: "unavailable", message: "Saving details is temporarily unavailable. Your report is still on this page." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

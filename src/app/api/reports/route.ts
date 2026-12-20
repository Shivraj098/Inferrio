import "server-only";
import { getClientIp, hashIp } from "@/lib/intake/guard";
import { getBackend } from "@/lib/report/backend";
import { handleCreateReport } from "@/lib/report/create-report";
import { siteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { store, limiter } = getBackend();
    const body = await request.text();
    const result = await handleCreateReport(body, {
      store,
      limiter,
      ipHash: hashIp(getClientIp(request.headers), process.env.IP_HASH_SALT ?? "dev-salt"),
      siteUrl: siteUrl(),
    });
    const headers: Record<string, string> = { "Cache-Control": "no-store" };
    if (result.retryAfterSec) headers["Retry-After"] = String(result.retryAfterSec);
    return Response.json(result.body, { status: result.status, headers });
  } catch {
    console.error("[reports] unexpected failure");
    return Response.json(
      { ok: false, code: "sharing_unavailable", message: "Sharing is temporarily unavailable. Your report is still on this page." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

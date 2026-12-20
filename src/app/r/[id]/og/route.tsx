import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/brand";
import { getBackend } from "@/lib/report/backend";
import { isValidReportId } from "@/lib/report/id";
import { formatUsd } from "@/lib/format";
import { describeSavings } from "@/lib/report/view-model";
import { siteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIZE = { width: 1200, height: 630 };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidReportId(id)) return new Response("Not found", { status: 404 });
  const { store } = getBackend();
  let report = null;
  try {
    report = store ? await store.get(id) : null;
  } catch {
    report = null;
  }
  if (!report) return new Response("Not found", { status: 404 });

  // Only public, allowlisted fields reach this image.
  const { detail } = describeSavings(report.analysis);
  const efficient = report.analysis.alreadyEfficient;
  const lead = efficient ? "This LLM setup is" : "This LLM setup could save";
  const figure = efficient ? "Already efficient" : `${formatUsd(report.analysis.savingsAnnual)} a year`;
  const figureSize = figure.length > 16 ? 92 : figure.length > 12 ? 112 : 128;
  const host = siteUrl().replace(/^https?:\/\//, "");

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f3f5f8", color: "#0f1b2d", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 40, fontWeight: 700 }}>
          <div style={{ width: 44, height: 44, borderRadius: 11, background: "#0f1b2d", display: "flex", marginRight: 16 }} />
          {APP_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 38, color: "#566377", marginBottom: 8 }}>{lead}</div>
          <div style={{ display: "flex", fontSize: figureSize, fontWeight: 800, lineHeight: 1.02, whiteSpace: "nowrap", color: efficient ? "#0f1b2d" : "#0b7a53" }}>{figure}</div>
          <div style={{ display: "flex", fontSize: 34, color: "#0f1b2d", marginTop: 28 }}>{detail}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#566377" }}>
          <div style={{ display: "flex" }}>LLM cost report</div>
          <div style={{ display: "flex" }}>Check your own bill at {host}</div>
        </div>
      </div>
    ),
    { ...SIZE, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}

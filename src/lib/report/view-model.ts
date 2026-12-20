import { findModel } from "@/lib/catalog/models";
import type { LineAnalysis, WorkloadAnalysis } from "@/lib/engine/analyze";
import { formatUsd } from "@/lib/format";

const label = (id: string) => findModel(id)?.label ?? id;

export interface LineMeta {
  /** What to call the workload. Public reports use a generic label, never the user's own name for it. */
  title: string;
  taskLabel: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
}

export type ChangeKind = "switch" | "route" | "levers" | "none";

export interface ChangeSummary {
  kind: ChangeKind;
  headline: string;
}

/** One plain sentence that says what to change on this line. */
export function summariseChange(line: LineAnalysis): ChangeSummary {
  const switched = line.recommendedModelId !== line.currentModelId;
  const c = line.contributions;
  const priceLevers = c.caching + c.batch > 1e-9;
  const withLevers = [c.caching > 1e-9 ? "prompt caching" : null, c.batch > 1e-9 ? "batch pricing" : null].filter(Boolean).join(" and ");

  if (switched && line.routedModelId) {
    return { kind: "switch", headline: `Move to ${label(line.recommendedModelId)} and send ${Math.round(line.easyShare * 100)}% of easy requests to ${label(line.routedModelId)}` };
  }
  if (switched) {
    return { kind: "switch", headline: `Move to ${label(line.recommendedModelId)}${withLevers ? `, with ${withLevers}` : ""}` };
  }
  if (line.routedModelId) {
    return { kind: "route", headline: `Keep ${label(line.currentModelId)} for harder requests and send ${Math.round(line.easyShare * 100)}% of easy ones to ${label(line.routedModelId)}` };
  }
  if (priceLevers) return { kind: "levers", headline: `Keep ${label(line.currentModelId)} and use ${withLevers}` };
  return { kind: "none", headline: `No change recommended for ${label(line.currentModelId)}` };
}

export interface WaterfallStep {
  key: "downgrade" | "routing" | "caching" | "batch" | "committed";
  label: string;
  amount: number;
  /** Share of today's bill left after this step, 0-1. */
  remainingAfter: number;
  /** Committed capacity is an assumption, not a provider price. */
  assumed: boolean;
}

/** The steps that actually saved money, in the order they were applied, for the waterfall chart. */
export function waterfallSteps(
  baseline: number,
  c: { downgrade: number; routing: number; caching: number; batch: number; committed: number },
): WaterfallStep[] {
  const all: Omit<WaterfallStep, "remainingAfter">[] = [
    { key: "downgrade", label: "Cheaper model", amount: c.downgrade, assumed: false },
    { key: "routing", label: "Routing easy requests", amount: c.routing, assumed: false },
    { key: "caching", label: "Prompt caching", amount: c.caching, assumed: false },
    { key: "batch", label: "Batch pricing", amount: c.batch, assumed: false },
    { key: "committed", label: "Committed capacity (assumed 20%)", amount: c.committed, assumed: true },
  ];
  let remaining = baseline;
  const out: WaterfallStep[] = [];
  for (const step of all) {
    if (step.amount <= 1e-9) continue;
    remaining -= step.amount;
    out.push({ ...step, remainingAfter: baseline > 0 ? Math.max(0, remaining / baseline) : 0 });
  }
  return out;
}

/** The one-line story of a report, shared by the page metadata and the social preview image. */
export function describeSavings(a: WorkloadAnalysis): { headline: string; detail: string } {
  const count = `${a.lines.length} ${a.lines.length === 1 ? "workload" : "workloads"}`;
  if (a.alreadyEfficient) {
    return { headline: "Already efficient", detail: `${formatUsd(a.baselineMonthly)} a month across ${count}, with no cheaper suitable option found` };
  }
  return {
    headline: `Could save ${formatUsd(a.savingsAnnual)} a year`,
    detail: `${formatUsd(a.baselineMonthly)} a month down to ${formatUsd(a.optimizedMonthly)} across ${count}`,
  };
}

import { formatUsd } from "@/lib/format";
import { waterfallSteps } from "@/lib/report/view-model";
import type { Contributions } from "@/lib/engine/analyze";
import { cn } from "@/lib/utils";

const COLORS = {
  downgrade: "bg-brand",
  routing: "bg-[#0e7c86]",
  caching: "bg-[#a05a00]",
  batch: "bg-[#6a3fb5]",
  committed: "bg-ok/70",
} as const;

interface Props {
  baseline: number;
  optimized: number;
  contributions: Contributions;
}

/**
 * Today's bill stepping down lever by lever. Each bar starts where the previous
 * step left the bill and is as wide as that lever's saving. Amounts are always
 * printed, so the chart never relies on colour or length alone.
 */
export function Waterfall({ baseline, optimized, contributions }: Props) {
  const steps = waterfallSteps(baseline, contributions);
  const summary = steps.map((s) => `${s.label} saves ${formatUsd(s.amount)}`).join("; ");
  return (
    <figure aria-label="How each lever lowers the monthly bill" className="m-0">
      <p className="sr-only">
        Monthly bill falls from {formatUsd(baseline)} to {formatUsd(optimized)}. {summary}.
      </p>
      <ol className="flex flex-col gap-3">
        <li className="grid grid-cols-[minmax(0,9.5rem)_1fr_auto] items-center gap-x-3 sm:grid-cols-[13rem_1fr_auto]">
          <span className="text-sm font-medium">Today</span>
          <span aria-hidden className="h-6 rounded-sm bg-ink" />
          <span className="text-sm font-semibold tabular-nums">{formatUsd(baseline)}</span>
        </li>
        {steps.map((step) => {
          const widthPct = baseline > 0 ? (step.amount / baseline) * 100 : 0;
          const leftPct = step.remainingAfter * 100;
          return (
            <li key={step.key} className="grid grid-cols-[minmax(0,9.5rem)_1fr_auto] items-center gap-x-3 sm:grid-cols-[13rem_1fr_auto]">
              <span className="text-sm text-ink">{step.label}</span>
              <span aria-hidden className="relative block h-6 rounded-sm bg-line/50">
                <span
                  className={cn("absolute inset-y-0 rounded-sm", COLORS[step.key], step.assumed && "opacity-90 [background-image:repeating-linear-gradient(135deg,transparent_0_5px,rgba(255,255,255,.35)_5px_8px)]")}
                  style={{ left: `${leftPct}%`, width: `${Math.max(widthPct, 0.8)}%` }}
                />
              </span>
              <span className="text-sm font-semibold tabular-nums text-ok">-{formatUsd(step.amount)}</span>
            </li>
          );
        })}
        <li className="grid grid-cols-[minmax(0,9.5rem)_1fr_auto] items-center gap-x-3 border-t border-line pt-3 sm:grid-cols-[13rem_1fr_auto]">
          <span className="text-sm font-semibold">After changes</span>
          <span aria-hidden className="relative block h-6 rounded-sm bg-line/50">
            <span className="absolute inset-y-0 left-0 rounded-sm bg-ok" style={{ width: `${baseline > 0 ? Math.max((optimized / baseline) * 100, 0.8) : 0}%` }} />
          </span>
          <span className="text-sm font-bold tabular-nums">{formatUsd(optimized)}</span>
        </li>
      </ol>
    </figure>
  );
}

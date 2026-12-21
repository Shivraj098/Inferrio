import { findModel } from "@/lib/catalog/models";
import type { LineAnalysis } from "@/lib/engine/analyze";
import { TIER_LABELS } from "@/lib/engine/tiers";
import { formatCount, formatRate, formatUsd } from "@/lib/format";
import { summariseChange, type LineMeta } from "@/lib/report/view-model";
import { Waterfall } from "./waterfall";

const name = (id: string) => findModel(id)?.label ?? id;

interface Props {
  line: LineAnalysis;
  meta: LineMeta;
}

export function LineCard({ line, meta }: Props) {
  const change = summariseChange(line);
  const saves = line.savings > 0.005;
  return (
    <article className="rounded-2xl border border-line bg-white p-5 sm:p-7">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold tracking-tight">{meta.title}</h3>
          <p className="mt-0.5 text-sm text-muted">
            {name(line.currentModelId)}, {meta.taskLabel.toLowerCase()}, {formatCount(meta.requestsPerMonth)} requests a month,{" "}
            {formatCount(meta.avgInputTokens)} tokens in and {formatCount(meta.avgOutputTokens)} out each
          </p>
        </div>
        <p className="tabular-nums">
          <span className="block text-sm text-muted line-through decoration-muted/60">{formatUsd(line.baseline)} today</span>
          <span className="block text-lg font-bold">
            {formatUsd(line.optimized)} <span className="text-sm font-medium text-muted">a month after</span>
          </span>
          <span className={saves ? "text-sm font-semibold text-ok" : "text-sm text-muted"}>
            {saves ? `Saves ${formatUsd(line.savings)} a month` : "No saving found"}
          </span>
        </p>
      </header>

      <div className="mt-5 rounded-xl bg-brand-wash px-4 py-3.5">
        <p className="text-[15px] font-semibold text-ink">{change.headline}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-ink/80">{line.reason}</p>
      </div>

      {saves ? (
        <div className="mt-6">
          <h4 className="mb-3 text-sm font-semibold">Where the saving comes from</h4>
          <Waterfall baseline={line.baseline} optimized={line.optimized} contributions={line.contributions} />
        </div>
      ) : null}

      {line.notes.length > 0 ? (
        <ul className="mt-5 list-disc space-y-1 pl-5 text-sm text-muted">
          {line.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}

      {line.alternatives.length > 0 ? (
        <div className="mt-6">
          <h4 className="mb-3 text-sm font-semibold">Top suitable model options</h4>
          <ol className="grid gap-3 lg:grid-cols-3">
            {line.alternatives.map((alt) => (
              <li key={alt.modelId} className="flex flex-col gap-2 rounded-xl border border-line p-4">
                <div>
                  <p className="font-semibold">{name(alt.modelId)}</p>
                  <p className="text-[13px] text-muted">
                    Tier {alt.tier}: {TIER_LABELS[alt.tier]}
                  </p>
                </div>
                <p className="text-sm tabular-nums">
                  <span className="text-lg font-bold">{formatUsd(alt.monthlyCost)}</span> a month after caching and batch
                </p>
                <p className="text-[13px] tabular-nums text-muted">
                  {formatRate(alt.inputPerM)} in / {formatRate(alt.outputPerM)} out per 1M tokens
                </p>
                <p className="text-[13px] leading-snug text-ink/80">{alt.tradeoff}</p>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="mt-6 text-sm text-muted">No other model with a documented quality placement meets this workload&rsquo;s requirement.</p>
      )}
    </article>
  );
}

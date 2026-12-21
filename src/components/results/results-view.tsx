import type { ReactNode } from "react";
import { COMMITTED_DISCOUNT, CACHE_HIT_RATE, EASY_SHARE_BY_TASK } from "@/lib/engine/assumptions";
import type { WorkloadAnalysis } from "@/lib/engine/analyze";
import { formatUsd } from "@/lib/format";
import type { LineMeta } from "@/lib/report/view-model";
import { TASK_LABELS, TASK_TYPES } from "@/lib/workload/schema";
import { LineCard } from "./line-card";
import { VerdictPanel } from "./verdict-panel";
import { Waterfall } from "./waterfall";

interface Props {
  analysis: WorkloadAnalysis;
  metas: LineMeta[];
  pricingChecked: string;
  /** Shown above the report, e.g. "Edit workloads". */
  toolbar?: ReactNode;
  /** Shown under the headline numbers, e.g. the share control. */
  actions?: ReactNode;
  headingRef?: React.Ref<HTMLHeadingElement>;
  /** Public reports hide the next-step panel, which is for the report's owner. */
  showVerdict?: boolean;
  /** The form or button shown inside the verdict panel. */
  verdictAction?: ReactNode;
  /** A section shown right after the verdict, e.g. save by email. */
  afterVerdict?: ReactNode;
  title?: string;
  footer?: ReactNode;
}

export function ResultsView({ analysis, metas, pricingChecked, toolbar, actions, headingRef, showVerdict = true, verdictAction, afterVerdict, title = "Your LLM cost report", footer }: Props) {
  const showTotals = analysis.lines.length > 1;
  return (
    <div className="flex flex-col gap-8">
      {toolbar}

      <section aria-labelledby="results-title">
        <h1 id="results-title" ref={headingRef} tabIndex={-1} className="mb-4 text-3xl font-bold tracking-tight outline-none sm:text-4xl">
          {title}
        </h1>
        <dl className="grid gap-px overflow-hidden rounded-2xl bg-white/15 bg-ink text-white sm:grid-cols-3">
          <div className="bg-ink px-6 py-6">
            <dt className="text-sm text-white/75">You spend today</dt>
            <dd className="mt-1 text-4xl font-bold tabular-nums tracking-tight">
              {formatUsd(analysis.baselineMonthly)}
              <span className="text-base font-normal text-white/75"> a month</span>
            </dd>
          </div>
          <div className="bg-ink px-6 py-6">
            <dt className="text-sm text-white/75">You could spend</dt>
            <dd className="mt-1 text-4xl font-bold tabular-nums tracking-tight">
              {formatUsd(analysis.optimizedMonthly)}
              <span className="text-base font-normal text-white/75"> a month</span>
            </dd>
          </div>
          <div className="bg-[#0b3d2e] px-6 py-6">
            <dt className="text-sm text-[#bdeed7]">You could save</dt>
            <dd className="mt-1 text-4xl font-bold tabular-nums tracking-tight text-[#8be5bd]">
              {formatUsd(analysis.savingsAnnual)}
              <span className="text-base font-normal text-[#bdeed7]"> a year</span>
            </dd>
          </div>
        </dl>
        {actions ? <div className="mt-4">{actions}</div> : null}
      </section>

      {showVerdict ? <VerdictPanel verdict={analysis.verdict} alreadyEfficient={analysis.alreadyEfficient} savingsMonthly={analysis.savingsMonthly} action={verdictAction} /> : null}
      {afterVerdict}

      {showTotals && !analysis.alreadyEfficient ? (
        <section aria-labelledby="totals-title" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
          <h2 id="totals-title" className="mb-4 text-xl font-semibold tracking-tight">
            Where the saving comes from, across all workloads
          </h2>
          <Waterfall baseline={analysis.baselineMonthly} optimized={analysis.optimizedMonthly} contributions={analysis.contributions} />
        </section>
      ) : null}

      <section aria-labelledby="lines-title" className="flex flex-col gap-5">
        <h2 id="lines-title" className="text-xl font-semibold tracking-tight">
          {analysis.lines.length === 1 ? "Your workload" : "Workload by workload"}
        </h2>
        {analysis.lines.map((line, i) => (
          <LineCard key={line.lineId} line={line} meta={metas[i]!} />
        ))}
      </section>

      <details className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <summary className="cursor-pointer text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
          How this was calculated, and what to check before you switch
        </summary>
        <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink/85">
          <p>
            The pricing catalogue was last reviewed on {pricingChecked}; individual provider check dates are in PRICING_SOURCES.md. The steps are applied in this order, each on what the previous step left, so
            no saving is counted twice: a cheaper model that meets your quality requirement, routing an easy share of requests to a smaller model, prompt caching,
            batch pricing for requests that can wait, then an assumed {Math.round(COMMITTED_DISCOUNT * 100)}% committed-capacity discount.
          </p>
          <p>
            The committed discount is an assumption for this exercise, not a quote. Caching assumes {Math.round(CACHE_HIT_RATE * 100)}% of the repeated prefix is read from
            cache. Routing assumes this share of requests are easy:{" "}
            {TASK_TYPES.map((t) => `${TASK_LABELS[t].toLowerCase()} ${Math.round(EASY_SHARE_BY_TASK[t] * 100)}%`).join(", ")}; workloads that must stay frontier are never routed.
          </p>
          <p>
            Quality ratings come from public benchmark scores and the providers&rsquo; own documentation; some placements are judgement and are never recommended. These are estimates,
            not guarantees. Test any recommended model on your own prompts before you move traffic.
          </p>
        </div>
      </details>
      {footer}
    </div>
  );
}

export function metasFromLines(lines: { name: string; taskType: keyof typeof TASK_LABELS; requestsPerMonth: number; avgInputTokens: number; avgOutputTokens: number }[]): LineMeta[] {
  return lines.map((l, i) => ({
    title: l.name.trim() || `Workload ${i + 1}`,
    taskLabel: TASK_LABELS[l.taskType],
    requestsPerMonth: l.requestsPerMonth,
    avgInputTokens: l.avgInputTokens,
    avgOutputTokens: l.avgOutputTokens,
  }));
}

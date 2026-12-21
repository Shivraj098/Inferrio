"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { analyzeWorkloads, type WorkloadAnalysis } from "@/lib/engine/analyze";
import { PRICING_CHECKED } from "@/lib/engine/pricing";
import type { LineMeta } from "@/lib/report/view-model";
import type { ValidWorkloadLine } from "@/lib/workload/schema";
import { metasFromLines, ResultsView } from "./results/results-view";
import { ShareControl } from "./results/share-control";
import { MeterlineAction, PriceAlertAction, SaveByEmailPanel } from "./results/verdict-actions";
import { useSharedReport } from "./results/use-shared-report";
import { WorkloadForm } from "./workload/workload-form";

interface Computed {
  runId: number;
  analysis: WorkloadAnalysis;
  metas: LineMeta[];
  lines: ValidWorkloadLine[];
}

/** Holds the one decision the page makes: show the form, or show the report for what was entered. */
export function HomeFlow({ hero }: { hero: ReactNode }) {
  const [computed, setComputed] = useState<Computed | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const runs = useRef(0);

  useEffect(() => {
    if (!computed) return;
    window.scrollTo({ top: 0 });
    heading.current?.focus();
  }, [computed]);

  if (computed) {
    return (
      <ComputedResults
        key={computed.runId}
        computed={computed}
        headingRef={heading}
        toolbar={
          <div>
            <button
              type="button"
              onClick={() => setComputed(null)}
              className="h-11 rounded-lg border border-line bg-white px-4 text-[15px] font-medium text-ink hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Edit workloads
            </button>
          </div>
        }
      />
    );
  }

  return (
    <>
      {hero}
      <section id="workloads" aria-label="Your workloads" className="scroll-mt-6">
        <WorkloadForm
          onCalculate={(lines) => setComputed({ runId: ++runs.current, analysis: analyzeWorkloads(lines), metas: metasFromLines(lines), lines })}
        />
      </section>
    </>
  );
}

function ComputedResults({ computed, headingRef, toolbar }: { computed: Computed; headingRef: React.Ref<HTMLHeadingElement>; toolbar: ReactNode }) {
  const { report, ensure } = useSharedReport(computed.lines);
  const { verdict } = computed.analysis;
  return (
    <ResultsView
      analysis={computed.analysis}
      metas={computed.metas}
      pricingChecked={PRICING_CHECKED}
      headingRef={headingRef}
      toolbar={toolbar}
      actions={<ShareControl report={report} ensureReport={ensure} />}
      verdictAction={verdict === "high" ? <MeterlineAction ensureReport={ensure} /> : <PriceAlertAction ensureReport={ensure} />}
      afterVerdict={<SaveByEmailPanel ensureReport={ensure} />}
    />
  );
}

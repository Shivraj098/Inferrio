"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ComputedResult } from "./results/computed-results";
import { WorkloadForm } from "./workload/workload-form";

const ComputedResults = dynamic(
  () => import("./results/computed-results").then((module) => module.ComputedResults),
  {
    loading: () => (
      <div role="status" aria-live="polite" className="rounded-2xl border border-line bg-white p-6 text-sm text-muted">
        Preparing your cost report…
      </div>
    ),
  },
);

/** Holds the one decision the page makes: show the form, or show the report for what was entered. */
export function HomeFlow({ hero, below }: { hero: ReactNode; below?: ReactNode }) {
  const [computed, setComputed] = useState<ComputedResult | null>(null);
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
          onCalculate={async (lines) => {
            // Keep the analysis engine out of the initial landing-page bundle.
            // It is loaded only after the user explicitly asks for a calculation.
            const { analyzeWorkloads } = await import("@/lib/engine/analyze");
            setComputed({ runId: ++runs.current, analysis: analyzeWorkloads(lines), lines });
          }}
        />
      </section>
      {below}
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { isComplete } from "@/lib/workload/schema";
import { useWorkloadStore } from "@/lib/workload/store";
import { WorkloadLineEditor } from "./workload-line-editor";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export function WorkloadForm() {
  const lines = useWorkloadStore((s) => s.lines);
  const addLine = useWorkloadStore((s) => s.addLine);
  const reset = useWorkloadStore((s) => s.reset);
  const [hydrated, setHydrated] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    // Restore saved lines after mount so the server and first client render match.
    Promise.resolve(useWorkloadStore.persist.rehydrate()).finally(() => setHydrated(true));
  }, []);

  if (!hydrated) {
    return <div aria-hidden className="h-[34rem] animate-pulse rounded-2xl border border-line bg-white/60" />;
  }

  const readyCount = lines.filter(isComplete).length;
  const totalRequests = lines.reduce((sum, l) => sum + (l.requestsPerMonth ?? 0), 0);

  return (
    <div className="flex flex-col gap-5">
      {lines.map((line, index) => (
        <WorkloadLineEditor key={line.id} line={line} index={index} canRemove={lines.length > 1} />
      ))}

      <button
        type="button"
        onClick={addLine}
        className="h-12 rounded-2xl border-2 border-dashed border-line text-[15px] font-medium text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Add another workload
      </button>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink px-6 py-5 text-white">
        <div>
          <p className="text-sm text-white/75">
            {readyCount} of {lines.length} {lines.length === 1 ? "workload" : "workloads"} ready
          </p>
          <p className="text-2xl font-semibold tabular-nums tracking-tight">
            {compact.format(totalRequests)} <span className="text-base font-normal text-white/75">requests / month</span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <button
            type="button"
            disabled
            className="h-11 cursor-not-allowed rounded-lg bg-white/15 px-5 text-[15px] font-semibold text-white/70"
          >
            Calculate savings
          </button>
          <p className="text-[13px] text-white/75">The cost engine arrives in the next update.</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm text-muted">
        <p>Your entries are saved in this browser only and survive a reload.</p>
        <button
          type="button"
          onClick={() => {
            if (confirmingReset) {
              reset();
              setConfirmingReset(false);
            } else {
              setConfirmingReset(true);
            }
          }}
          onBlur={() => setConfirmingReset(false)}
          className="h-10 shrink-0 rounded-lg px-3 font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
        >
          {confirmingReset ? "Click again to clear everything" : "Clear all"}
        </button>
      </div>
    </div>
  );
}

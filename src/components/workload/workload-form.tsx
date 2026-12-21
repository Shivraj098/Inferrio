"use client";

import { useEffect, useRef, useState } from "react";
import { isComplete, workloadLineSchema, type ValidWorkloadLine } from "@/lib/workload/schema";
import { useWorkloadStore } from "@/lib/workload/store";
import { IntakePanel } from "./intake-panel";
import { WorkloadLineEditor } from "./workload-line-editor";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

interface Props {
  onCalculate: (lines: ValidWorkloadLine[]) => void | Promise<void>;
}

export function WorkloadForm({ onCalculate }: Props) {
  const lines = useWorkloadStore((s) => s.lines);
  const reviewIds = useWorkloadStore((s) => s.reviewIds);
  const addLine = useWorkloadStore((s) => s.addLine);
  const reset = useWorkloadStore((s) => s.reset);
  const confirmReview = useWorkloadStore((s) => s.confirmReview);
  const discardReview = useWorkloadStore((s) => s.discardReview);
  const [hydrated, setHydrated] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [calculating, setCalculating] = useState(false);
  const [calculationError, setCalculationError] = useState<string | null>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Restore saved lines after mount so the server and first client render match.
    Promise.resolve(useWorkloadStore.persist.rehydrate()).finally(() => setHydrated(true));
  }, []);

  if (!hydrated) {
    return <div aria-hidden className="h-[34rem] animate-pulse rounded-2xl border border-line bg-white/60" />;
  }

  const reviewing = reviewIds.length > 0;
  const reviewLines = lines.filter((l) => reviewIds.includes(l.id));
  const reviewReady = reviewLines.every(isComplete);
  const readyCount = lines.filter(isComplete).length;
  const canCalculate = !reviewing && readyCount === lines.length;
  const totalRequests = lines.reduce((sum, l) => sum + (l.requestsPerMonth ?? 0), 0);

  async function calculate() {
    if (!canCalculate || calculating) return;
    setCalculating(true);
    setCalculationError(null);
    try {
      await onCalculate(lines.map((l) => workloadLineSchema.parse(l)));
    } catch {
      setCalculationError("We couldn't calculate this report. Check your workload details and try again.");
    } finally {
      setCalculating(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <IntakePanel
        onApplied={(_added, w) => {
          setWarnings(w);
          requestAnimationFrame(() => reviewHeading.current?.focus());
        }}
      />

      {reviewing ? (
        <section aria-labelledby="review-title" className="rounded-2xl border-2 border-brand bg-brand-wash p-5 sm:p-6">
          <h2 id="review-title" ref={reviewHeading} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
            Check what we filled in ({reviewLines.length} {reviewLines.length === 1 ? "workload" : "workloads"})
          </h2>
          <p className="mt-1 text-[15px] text-ink/80">
            Tags show values we estimated or defaulted instead of values you stated. Edit anything, then confirm. Nothing is
            calculated until you do.
          </p>
          {warnings.length > 0 ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink/80">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!reviewReady}
              onClick={() => {
                confirmReview();
                setWarnings([]);
              }}
              className="h-11 rounded-lg bg-brand px-5 text-[15px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
              Looks right
            </button>
            <button
              type="button"
              onClick={() => {
                discardReview();
                setWarnings([]);
              }}
              className="h-11 rounded-lg border border-line bg-white px-5 text-[15px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Discard these
            </button>
            {!reviewReady ? <p className="text-sm text-ink/80">Fill in the fields tagged &ldquo;Needed&rdquo; to continue.</p> : null}
          </div>
        </section>
      ) : null}

      <h2 className="mt-2 text-lg font-semibold tracking-tight">Or fill in your workloads yourself</h2>

      {lines.map((line, index) => (
        <WorkloadLineEditor
          key={line.id}
          line={line}
          index={index}
          canRemove={lines.length > 1}
          reviewing={reviewIds.includes(line.id)}
        />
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
            disabled={!canCalculate || calculating}
            onClick={calculate}
            className="h-11 rounded-lg bg-white px-5 text-[15px] font-semibold text-ink transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/70"
          >
            {calculating ? "Calculating…" : "Calculate savings"}
          </button>
          <p className="text-[13px] text-white/75" aria-live="polite">
            {calculating ? "Running the cost analysis…" : reviewing ? "Confirm the review above first." : readyCount < lines.length ? "Fill in every workload to calculate." : "Free, and no signup needed."}
          </p>
        </div>
      </div>

      {calculationError ? (
        <p role="alert" className="rounded-lg border border-danger/30 bg-white px-4 py-3 text-sm text-danger">
          {calculationError}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3 text-sm text-muted">
        <p>Your entries are saved in this browser only and survive a reload.</p>
        <button
          type="button"
          onClick={() => {
            if (confirmingReset) {
              reset();
              setWarnings([]);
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

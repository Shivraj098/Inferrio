"use client";

import { useCallback, useRef, useState } from "react";
import { requestShare } from "@/lib/report/client";
import type { ValidWorkloadLine } from "@/lib/workload/schema";

export type SharedReport = { id: string; url: string };

/**
 * Creates the public report at most once per calculation, however many things
 * (the share button, the save-by-email form, the Meterline form) ask for it.
 */
export function useSharedReport(lines: ValidWorkloadLine[]) {
  const [report, setReport] = useState<SharedReport | null>(null);
  const inFlight = useRef<Promise<{ ok: true; report: SharedReport } | { ok: false; message: string }> | null>(null);

  const ensure = useCallback(async () => {
    if (report) return { ok: true as const, report };
    if (!inFlight.current) {
      inFlight.current = requestShare(lines).then((outcome) => {
        inFlight.current = null;
        if (!outcome.ok) return { ok: false as const, message: outcome.message };
        const created = { id: outcome.id, url: outcome.url };
        setReport(created);
        return { ok: true as const, report: created };
      });
    }
    return inFlight.current;
  }, [lines, report]);

  return { report, ensure };
}

export type EnsureReport = ReturnType<typeof useSharedReport>["ensure"];

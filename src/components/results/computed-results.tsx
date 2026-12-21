"use client";

import type { ReactNode, Ref } from "react";
import { PRICING_CHECKED } from "@/lib/engine/pricing";
import type { WorkloadAnalysis } from "@/lib/engine/analyze";
import type { ValidWorkloadLine } from "@/lib/workload/schema";
import { metasFromLines, ResultsView } from "./results-view";
import { ShareControl } from "./share-control";
import { MeterlineAction, PriceAlertAction, SaveByEmailPanel } from "./verdict-actions";
import { useSharedReport } from "./use-shared-report";

export interface ComputedResult {
  runId: number;
  analysis: WorkloadAnalysis;
  lines: ValidWorkloadLine[];
}

interface Props {
  computed: ComputedResult;
  headingRef: Ref<HTMLHeadingElement>;
  toolbar: ReactNode;
}

export function ComputedResults({ computed, headingRef, toolbar }: Props) {
  const { report, ensure } = useSharedReport(computed.lines);
  const { verdict } = computed.analysis;
  return (
    <ResultsView
      analysis={computed.analysis}
      metas={metasFromLines(computed.lines)}
      pricingChecked={PRICING_CHECKED}
      headingRef={headingRef}
      toolbar={toolbar}
      actions={<ShareControl report={report} ensureReport={ensure} />}
      verdictAction={verdict === "high" ? <MeterlineAction ensureReport={ensure} /> : <PriceAlertAction ensureReport={ensure} />}
      afterVerdict={<SaveByEmailPanel ensureReport={ensure} />}
    />
  );
}

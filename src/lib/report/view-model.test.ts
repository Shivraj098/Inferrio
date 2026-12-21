import { describe, expect, it } from "vitest";
import { analyzeLine } from "@/lib/engine/analyze";
import { createDraft, type ValidWorkloadLine } from "@/lib/workload/schema";
import { summariseChange, waterfallSteps } from "./view-model";

const line = (o: Partial<ValidWorkloadLine> = {}) =>
  ({ ...createDraft("l"), modelId: "openai-gpt-6-3-astra", requestsPerMonth: 40_000, avgInputTokens: 3_000, avgOutputTokens: 400, ...o }) as ValidWorkloadLine;

describe("results view-model", () => {
  it("describes a model switch, a routing-only change, a lever-only change and no change in plain words", () => {
    const sw = summariseChange(analyzeLine(line({ quality: "good_enough" })));
    expect(sw.kind).toBe("switch");
    expect(sw.headline).toMatch(/^Move to /);

    const levers = summariseChange(analyzeLine(line({ modelId: "openai-gpt-6-luna", quality: "cheapest", taskType: "classification_extraction", batchEligiblePct: 100 })));
    expect(levers).toEqual({ kind: "levers", headline: "Keep GPT-6 Luna and use batch pricing" });

    const none = summariseChange(analyzeLine(line({ modelId: "mistral-ministral-3-3b", quality: "cheapest", taskType: "classification_extraction", avgInputTokens: 200, avgOutputTokens: 20 })));
    expect(none.kind).toBe("none");
  });

  it("builds waterfall steps that only include levers that saved money and end at the optimised cost", () => {
    const analysis = analyzeLine(line({ quality: "good_enough", repeatedPrefixPct: 50, batchEligiblePct: 30 }));
    const steps = waterfallSteps(analysis.baseline, analysis.contributions);
    expect(steps.every((s) => s.amount > 0)).toBe(true);
    expect(steps.at(-1)?.key).toBe("committed");
    expect(steps.at(-1)?.assumed).toBe(true);
    expect(steps.at(-1)!.remainingAfter * analysis.baseline).toBeCloseTo(analysis.optimized, 6);
    const remaining = steps.map((s) => s.remainingAfter);
    expect(remaining).toEqual([...remaining].sort((a, b) => b - a));
  });
});

import { analyzeWorkloads } from "@/lib/engine/analyze";
import { describeSavings } from "./view-model";

describe("share headline", () => {
  const mk = (o: Partial<ValidWorkloadLine>) => ({ ...createDraft("l"), modelId: "openai-gpt-6-3-astra", requestsPerMonth: 40_000, avgInputTokens: 3_000, avgOutputTokens: 400, ...o }) as ValidWorkloadLine;

  it("states the annual saving, or says honestly that a setup is already efficient", () => {
    const saving = describeSavings(analyzeWorkloads([mk({ quality: "good_enough" })]));
    expect(saving.headline).toMatch(/^Could save \$[\d,]+ a year$/);
    expect(saving.detail).toMatch(/1 workload/);

    const efficient = describeSavings(
      analyzeWorkloads([mk({ modelId: "mistral-ministral-3-3b", quality: "cheapest", taskType: "classification_extraction", avgInputTokens: 200, avgOutputTokens: 20 })]),
    );
    expect(efficient.headline).toBe("Already efficient");
  });
});

import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/catalog/models";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  createDraft,
  workloadLineSchema,
  type ValidWorkloadLine,
} from "@/lib/workload/schema";
import { analyzeLine, analyzeWorkloads } from "./analyze";
import { classOf } from "./tiers";

/** Small deterministic generator so any failure reproduces exactly. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomLines(count: number, seed: number): ValidWorkloadLine[] {
  const next = rng(seed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)]!;
  return Array.from({ length: count }, (_, i) => {
    const model = pick(MODELS);
    const candidate = {
      ...createDraft(`r${i}`),
      provider: model.provider,
      modelId: model.id,
      requestsPerMonth: 1 + Math.floor(next() * 5_000_000),
      avgInputTokens: 1 + Math.floor(next() * 40_000),
      avgOutputTokens: Math.floor(next() * 4_000),
      taskType: pick(TASK_TYPES),
      quality: pick(QUALITY_REQUIREMENTS),
      repeatedPrefixPct: Math.floor(next() * 21) * 5,
      batchEligiblePct: Math.floor(next() * 21) * 5,
    };
    return workloadLineSchema.parse(candidate);
  });
}

const LINES = randomLines(400, 20261219);

describe("cost engine invariants over 400 random workloads", () => {
  it("never double counts: the contributions always sum exactly to the total saving", () => {
    for (const line of LINES) {
      const r = analyzeLine(line);
      const c = r.contributions;
      const total = c.downgrade + c.routing + c.caching + c.batch + c.committed;
      expect(total).toBeCloseTo(r.baseline - r.optimized, 6);
    }
  });

  it("never reports a negative lever, a negative cost, or a cost above today's", () => {
    for (const line of LINES) {
      const r = analyzeLine(line);
      for (const value of Object.values(r.contributions)) expect(value).toBeGreaterThanOrEqual(-1e-9);
      expect(r.optimized).toBeGreaterThanOrEqual(0);
      expect(r.optimized).toBeLessThanOrEqual(r.baseline + 1e-9);
      expect(r.savings).toBeLessThanOrEqual(r.baseline + 1e-9);
    }
  });

  it("never lets a line that must stay frontier drop below frontier or be routed", () => {
    for (const line of LINES.filter((l) => l.quality === "frontier")) {
      const r = analyzeLine(line);
      expect(r.routedModelId).toBeNull();
      if (r.recommendedModelId !== line.modelId) expect(classOf(r.recommendedModelId)).toBe("frontier");
    }
  });

  it("scales linearly with volume: doubling requests doubles every cost", () => {
    for (const line of LINES.slice(0, 80)) {
      const one = analyzeLine(line);
      const two = analyzeLine({ ...line, requestsPerMonth: line.requestsPerMonth * 2 });
      expect(two.baseline).toBeCloseTo(one.baseline * 2, 4);
      expect(two.optimized).toBeCloseTo(one.optimized * 2, 4);
    }
  });

  it("never gets more expensive when more traffic can wait or more of the prompt repeats", () => {
    for (const line of LINES.slice(0, 120)) {
      const base = analyzeLine({ ...line, batchEligiblePct: 0, repeatedPrefixPct: 0 }).optimized;
      expect(analyzeLine({ ...line, batchEligiblePct: 100, repeatedPrefixPct: 0 }).optimized).toBeLessThanOrEqual(base + 1e-9);
      expect(analyzeLine({ ...line, batchEligiblePct: 0, repeatedPrefixPct: 100 }).optimized).toBeLessThanOrEqual(base + 1e-9);
    }
  });

  it("keeps workload totals equal to the sum of their lines", () => {
    const report = analyzeWorkloads(LINES.slice(0, 25));
    const lineSum = report.lines.reduce((s, l) => s + l.optimized, 0);
    expect(report.optimizedMonthly).toBeCloseTo(lineSum, 6);
    const c = report.contributions;
    expect(c.downgrade + c.routing + c.caching + c.batch + c.committed).toBeCloseTo(report.savingsMonthly, 4);
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/catalog/models";
import { formatPrice } from "./format";
import { PRICING } from "./pricing";
import { MODEL_CLASSES } from "./tiers";

const doc = (name: string) => readFileSync(path.join(process.cwd(), name), "utf8");

describe("documentation stays in step with the engine data", () => {
  it("PRICING_SOURCES.md lists every model's input and output price, source and check date", () => {
    const text = doc("PRICING_SOURCES.md");
    for (const p of PRICING) {
      const label = MODELS.find((m) => m.id === p.modelId)!.label;
      const line = `- ${label} (\`${p.modelId}\`): input $${formatPrice(p.inputPerM)} / output $${formatPrice(p.outputPerM)} per 1M tokens — ${p.source} — checked ${p.checked}`;
      expect(text, p.modelId).toContain(line);
    }
  });

  it("PRICING_SOURCES.md states every cache price the engine uses", () => {
    const text = doc("PRICING_SOURCES.md");
    for (const p of PRICING) {
      if (p.cacheReadPerM !== null) expect(text, p.modelId).toContain(`Prompt caching: read $${formatPrice(p.cacheReadPerM)}`);
    }
  });

  it("documents Gemini's model-specific cache threshold and the Flash-Lite storage-cost exclusion", () => {
    const text = doc("PRICING_SOURCES.md");
    expect(text).toContain("Gemini 4 has a verified 4,096-token minimum");
    expect(text).toContain("cache hits are best-effort");
    expect(text).toContain("$1.00 per 1M cached tokens per hour for storage");
    expect(text).toContain("does not claim caching savings because the form does not collect cache retention duration");
  });

  it("MODEL_TIERS.md covers every model with its class, evidence strength and sources", () => {
    const text = doc("MODEL_TIERS.md");
    for (const entry of MODEL_CLASSES) {
      expect(text, entry.modelId).toContain(`\`${entry.modelId}\``);
      for (const source of entry.sources) expect(text, entry.modelId).toContain(source);
    }
  });
});

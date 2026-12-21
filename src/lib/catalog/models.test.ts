import { describe, expect, it } from "vitest";
import { MODELS, PROVIDERS, PROVIDER_IDS, modelsForProvider } from "./models";

describe("model catalogue", () => {
  it("has at least 18 models and covers all six required provider categories", () => {
    expect(MODELS.length).toBeGreaterThanOrEqual(18);
    expect(PROVIDER_IDS).toHaveLength(6);
    for (const provider of PROVIDER_IDS) {
      expect(modelsForProvider(provider).length).toBeGreaterThan(0);
    }
    expect(PROVIDERS.map((p) => p.id).sort()).toEqual([...PROVIDER_IDS].sort());
  });

  it("includes a flagship and a smallest model for every provider", () => {
    for (const provider of PROVIDER_IDS) {
      const tiers = new Set(modelsForProvider(provider).map((m) => m.tier));
      expect(tiers.has("flagship")).toBe(true);
      expect(tiers.has("small")).toBe(true);
    }
  });

  it("includes flagship, mid and smallest lineup positions for providers with three current API choices", () => {
    for (const provider of PROVIDER_IDS.filter((id) => id !== "deepseek")) {
      const tiers = new Set(modelsForProvider(provider).map((m) => m.tier));
      expect(tiers.has("flagship"), `${provider} flagship`).toBe(true);
      expect(tiers.has("mid"), `${provider} mid-tier`).toBe(true);
      expect(tiers.has("small"), `${provider} smallest`).toBe(true);
    }

    // DeepSeek's official API currently lists V4 Pro and V4.1 Flash only.
    // Do not invent a third model to satisfy a catalogue count.
    expect(modelsForProvider("deepseek").map((m) => m.id).sort()).toEqual(["deepseek-flash", "deepseek-v4-pro"]);
  });

  it("uses unique model ids", () => {
    const ids = MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

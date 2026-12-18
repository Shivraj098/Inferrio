import { beforeEach, describe, expect, it, vi } from "vitest";
import { sanitizeNotes, type ReviewLine } from "./notes";
import { createDraft } from "./schema";

const data = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => data.get(k) ?? null,
  setItem: (k: string, v: string) => void data.set(k, v),
  removeItem: (k: string) => void data.delete(k),
});

const { useWorkloadStore } = await import("./store");

function review(id: string): ReviewLine {
  return {
    draft: { ...createDraft(id), name: "Tagger", requestsPerMonth: 200_000, avgInputTokens: null, avgOutputTokens: 50 },
    notes: {
      avgInputTokens: { kind: "missing", reason: "Not stated in your description." },
      batchEligiblePct: { kind: "inferred", reason: "Nightly job" },
    },
  };
}

beforeEach(() => {
  data.clear();
  useWorkloadStore.getState().reset();
});

describe("plain-English review state", () => {
  it("replaces the untouched starter line and marks the new lines as under review", () => {
    useWorkloadStore.getState().applyIntake([review("r1")]);
    const s = useWorkloadStore.getState();
    expect(s.lines.map((l) => l.id)).toEqual(["r1"]);
    expect(s.reviewIds).toEqual(["r1"]);
    expect(s.notes.r1?.batchEligiblePct?.kind).toBe("inferred");
  });

  it("appends to, and never overwrites, lines the user already filled in", () => {
    const { lines, updateLine, applyIntake } = useWorkloadStore.getState();
    updateLine(lines[0]!.id, { name: "My bot", requestsPerMonth: 100 });
    applyIntake([review("r1")]);
    const s = useWorkloadStore.getState();
    expect(s.lines).toHaveLength(2);
    expect(s.lines[0]?.name).toBe("My bot");
    expect(s.reviewIds).toEqual(["r1"]);
  });

  it("clears only the edited field's note, so editing counts as confirming that value", () => {
    useWorkloadStore.getState().applyIntake([review("r1")]);
    useWorkloadStore.getState().updateLine("r1", { avgInputTokens: 800 });
    const notes = useWorkloadStore.getState().notes.r1;
    expect(notes?.avgInputTokens).toBeUndefined();
    expect(notes?.batchEligiblePct?.kind).toBe("inferred");
  });

  it("confirming ends the review; discarding removes only the reviewed lines", () => {
    const { lines, updateLine, applyIntake } = useWorkloadStore.getState();
    updateLine(lines[0]!.id, { name: "Keep me" });
    applyIntake([review("r1")]);
    useWorkloadStore.getState().discardReview();
    let s = useWorkloadStore.getState();
    expect(s.lines.map((l) => l.name)).toEqual(["Keep me"]);
    expect(s.reviewIds).toEqual([]);

    s.applyIntake([review("r2")]);
    useWorkloadStore.getState().confirmReview();
    s = useWorkloadStore.getState();
    expect(s.lines).toHaveLength(2);
    expect(s.reviewIds).toEqual([]);
    expect(s.notes.r2).toBeUndefined();
  });

  it("survives a reload mid-review and repairs corrupted stored notes", async () => {
    useWorkloadStore.getState().applyIntake([review("r1")]);
    await useWorkloadStore.persist.rehydrate();
    expect(useWorkloadStore.getState().reviewIds).toEqual(["r1"]);

    const stored = JSON.parse(data.get("llm-workloads.v1")!);
    stored.state.notes.r1 = { avgInputTokens: { kind: "weird" }, taskType: "nope" };
    stored.state.reviewIds = ["r1", "ghost"];
    data.set("llm-workloads.v1", JSON.stringify(stored));
    await useWorkloadStore.persist.rehydrate();
    const s = useWorkloadStore.getState();
    expect(s.notes.r1).toEqual({});
    expect(s.reviewIds).toEqual(["r1"]);
    expect(sanitizeNotes("garbage")).toEqual({});
  });
});

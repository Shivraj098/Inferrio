"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { defaultModelFor, type ProviderId } from "@/lib/catalog/models";
import { DRAFT_FIELD_KEYS, sanitizeNotes, type FieldNotes, type ReviewLine } from "./notes";
import { createDraft, sanitizeLines, type WorkloadDraft } from "./schema";

const STORAGE_KEY = "llm-workloads.v1";

interface WorkloadState {
  lines: WorkloadDraft[];
  /** Unconfirmed notes (inferred / default / missing) by line id. */
  notes: Record<string, FieldNotes>;
  /** Lines added by plain-English intake that the user has not confirmed yet. */
  reviewIds: string[];
  addLine: () => void;
  duplicateLine: (id: string) => void;
  removeLine: (id: string) => void;
  updateLine: (id: string, patch: Partial<WorkloadDraft>) => void;
  setProvider: (id: string, provider: ProviderId) => void;
  applyIntake: (lines: ReviewLine[]) => void;
  confirmReview: () => void;
  discardReview: () => void;
  reset: () => void;
}

function newId(): string {
  return crypto.randomUUID();
}

const INITIAL_LINE_ID = "initial-line";

function isPristine(line: WorkloadDraft): boolean {
  const blank = createDraft(line.id);
  return (Object.keys(blank) as (keyof WorkloadDraft)[]).every((k) => line[k] === blank[k]);
}

/** Editing a field confirms it, so its note goes away. */
function withoutNotes(notes: FieldNotes | undefined, keys: string[]): FieldNotes | undefined {
  if (!notes) return notes;
  const next: FieldNotes = { ...notes };
  for (const key of DRAFT_FIELD_KEYS) if (keys.includes(key)) delete next[key];
  return next;
}

export const useWorkloadStore = create<WorkloadState>()(
  persist(
    (set) => ({
      lines: [createDraft(INITIAL_LINE_ID)],
      notes: {},
      reviewIds: [],
      addLine: () => set((s) => ({ lines: [...s.lines, createDraft(newId())] })),
      duplicateLine: (id) =>
        set((s) => {
          const index = s.lines.findIndex((l) => l.id === id);
          const source = s.lines[index];
          if (!source) return s;
          const copy: WorkloadDraft = { ...source, id: newId(), name: source.name ? `${source.name} (copy)` : "" };
          const lines = [...s.lines];
          lines.splice(index + 1, 0, copy);
          return { lines };
        }),
      removeLine: (id) =>
        set((s) => {
          if (s.lines.length <= 1) return s;
          const notes = { ...s.notes };
          delete notes[id];
          return { lines: s.lines.filter((l) => l.id !== id), notes, reviewIds: s.reviewIds.filter((r) => r !== id) };
        }),
      updateLine: (id, patch) =>
        set((s) => {
          const cleaned = withoutNotes(s.notes[id], Object.keys(patch));
          return {
            lines: s.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)),
            notes: cleaned ? { ...s.notes, [id]: cleaned } : s.notes,
          };
        }),
      setProvider: (id, provider) =>
        set((s) => {
          const cleaned = withoutNotes(s.notes[id], ["provider", "modelId"]);
          return {
            lines: s.lines.map((l) =>
              l.id === id ? { ...l, provider, modelId: defaultModelFor(provider).id } : l,
            ),
            notes: cleaned ? { ...s.notes, [id]: cleaned } : s.notes,
          };
        }),
      applyIntake: (incoming) =>
        set((s) => {
          const keepExisting = !(s.lines.length === 1 && s.lines[0] && isPristine(s.lines[0]));
          const taken = new Set(keepExisting ? s.lines.map((l) => l.id) : []);
          const added = incoming.map((r) => {
            const id = taken.has(r.draft.id) ? newId() : r.draft.id;
            taken.add(id);
            return { draft: { ...r.draft, id }, notes: r.notes };
          });
          const notes: Record<string, FieldNotes> = keepExisting ? { ...s.notes } : {};
          for (const a of added) notes[a.draft.id] = a.notes;
          return {
            lines: [...(keepExisting ? s.lines : []), ...added.map((a) => a.draft)],
            notes,
            reviewIds: [...(keepExisting ? s.reviewIds : []), ...added.map((a) => a.draft.id)],
          };
        }),
      confirmReview: () =>
        set((s) => {
          const notes = { ...s.notes };
          for (const id of s.reviewIds) delete notes[id];
          return { notes, reviewIds: [] };
        }),
      discardReview: () =>
        set((s) => {
          const drop = new Set(s.reviewIds);
          const remaining = s.lines.filter((l) => !drop.has(l.id));
          const notes = { ...s.notes };
          for (const id of drop) delete notes[id];
          return { lines: remaining.length > 0 ? remaining : [createDraft(newId())], notes, reviewIds: [] };
        }),
      reset: () => set({ lines: [createDraft(newId())], notes: {}, reviewIds: [] }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ lines: state.lines, notes: state.notes, reviewIds: state.reviewIds }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as { lines?: unknown; notes?: unknown; reviewIds?: unknown };
        const restored = sanitizeLines(p.lines);
        if (restored.length === 0) return current;
        const ids = new Set(restored.map((l) => l.id));
        const rawNotes = typeof p.notes === "object" && p.notes !== null ? (p.notes as Record<string, unknown>) : {};
        const notes: Record<string, FieldNotes> = {};
        for (const id of ids) if (id in rawNotes) notes[id] = sanitizeNotes(rawNotes[id]);
        const reviewIds = Array.isArray(p.reviewIds)
          ? p.reviewIds.filter((x): x is string => typeof x === "string" && ids.has(x))
          : [];
        return { ...current, lines: restored, notes, reviewIds };
      },
      // Hydrate manually after mount so server and first client render match.
      skipHydration: true,
    },
  ),
);

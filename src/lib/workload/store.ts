"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { defaultModelFor, type ProviderId } from "@/lib/catalog/models";
import { createDraft, sanitizeLines, type WorkloadDraft } from "./schema";

const STORAGE_KEY = "llm-workloads.v1";

interface WorkloadState {
  lines: WorkloadDraft[];
  addLine: () => void;
  duplicateLine: (id: string) => void;
  removeLine: (id: string) => void;
  updateLine: (id: string, patch: Partial<WorkloadDraft>) => void;
  setProvider: (id: string, provider: ProviderId) => void;
  reset: () => void;
}

function newId(): string {
  return crypto.randomUUID();
}

const INITIAL_LINE_ID = "initial-line";

export const useWorkloadStore = create<WorkloadState>()(
  persist(
    (set) => ({
      lines: [createDraft(INITIAL_LINE_ID)],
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
        set((s) => (s.lines.length <= 1 ? s : { lines: s.lines.filter((l) => l.id !== id) })),
      updateLine: (id, patch) =>
        set((s) => ({ lines: s.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),
      setProvider: (id, provider) =>
        set((s) => ({
          lines: s.lines.map((l) =>
            l.id === id ? { ...l, provider, modelId: defaultModelFor(provider).id } : l,
          ),
        })),
      reset: () => set({ lines: [createDraft(newId())] }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ lines: state.lines }),
      merge: (persisted, current) => {
        const restored = sanitizeLines((persisted as { lines?: unknown } | null)?.lines);
        return { ...current, lines: restored.length > 0 ? restored : current.lines };
      },
      // Hydrate manually after mount so server and first client render match.
      skipHydration: true,
    },
  ),
);

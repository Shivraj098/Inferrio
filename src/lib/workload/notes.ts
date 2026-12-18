import { z } from "zod";
import { sanitizeDraft, type WorkloadDraft } from "./schema";

/** Draft fields that can carry a note. These match the keys of WorkloadDraft. */
export const DRAFT_FIELD_KEYS = [
  "provider",
  "modelId",
  "taskType",
  "quality",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "repeatedPrefixPct",
  "batchEligiblePct",
] as const;
export type DraftFieldKey = (typeof DRAFT_FIELD_KEYS)[number];

/**
 * Attached to a draft field the user has not yet confirmed.
 *  - inferred: the model estimated it from hints in the description
 *  - default:  nothing was said, so a safe default was filled in
 *  - missing:  nothing was said and there is no safe default (the user must enter it)
 * Editing the field removes its note.
 */
export interface FieldNote {
  kind: "inferred" | "default" | "missing";
  reason: string;
}
export type FieldNotes = Partial<Record<DraftFieldKey, FieldNote>>;

export interface ReviewLine {
  draft: WorkloadDraft;
  notes: FieldNotes;
}

const noteSchema = z.object({
  kind: z.enum(["inferred", "default", "missing"]),
  reason: z.string().max(240),
});

/** Keeps only well-formed notes for known fields. Anything else is dropped. */
export function sanitizeNotes(raw: unknown): FieldNotes {
  if (typeof raw !== "object" || raw === null) return {};
  const out: FieldNotes = {};
  for (const key of DRAFT_FIELD_KEYS) {
    const parsed = noteSchema.safeParse((raw as Record<string, unknown>)[key]);
    if (parsed.success) out[key] = parsed.data;
  }
  return out;
}

/** Repairs a review line received from the server before it touches the form. */
export function sanitizeReviewLine(raw: unknown, fallbackId: string): ReviewLine | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as { draft?: unknown; notes?: unknown };
  const draft = sanitizeDraft(r.draft, fallbackId);
  if (!draft) return null;
  return { draft, notes: sanitizeNotes(r.notes) };
}

export function hasMissingNote(notes: FieldNotes | undefined): boolean {
  return !!notes && Object.values(notes).some((n) => n?.kind === "missing");
}

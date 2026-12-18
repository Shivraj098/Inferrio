import { z } from "zod";
import { MODELS, PROVIDER_IDS, defaultModelFor, findModel, type ProviderId } from "@/lib/catalog/models";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  createDraft,
  type QualityRequirement,
  type TaskType,
  type WorkloadDraft,
} from "@/lib/workload/schema";
import { MAX_LINES } from "./config";

/**
 * Contract between the Gemini response and the app.
 *
 * Every field carries `basis` so the UI can mark what the model guessed:
 *  - stated:   the user gave it (or it follows from a unit conversion)
 *  - inferred: the model estimated it from qualitative hints
 *  - unknown:  nothing was said; `value` is ignored
 *
 * The request schema deliberately avoids nulls and unions so it stays inside
 * the JSON Schema subset Gemini supports; unknown numbers are sent as 0 and
 * unknown choices as the literal "unknown".
 */
export const BASES = ["stated", "inferred", "unknown"] as const;
export type Basis = (typeof BASES)[number];

const MODEL_IDS = MODELS.map((m) => m.id);
export const UNKNOWN = "unknown" as const;

const reasonSchema = z.string().max(240);
const basisSchema = z.enum(BASES);

function numberField(min: number, max: number) {
  return z.object({ value: z.number().min(min).max(max), basis: basisSchema, reason: reasonSchema });
}
function enumField<T extends readonly [string, ...string[]]>(values: T) {
  return z.object({ value: z.enum([...values, UNKNOWN] as [string, ...string[]]), basis: basisSchema, reason: reasonSchema });
}

export const llmLineSchema = z.object({
  name: z.string().max(80),
  provider: enumField(PROVIDER_IDS),
  model: enumField(MODEL_IDS as [string, ...string[]]),
  taskType: enumField(TASK_TYPES),
  quality: enumField(QUALITY_REQUIREMENTS),
  requestsPerMonth: numberField(0, 100_000_000_000),
  avgInputTokens: numberField(0, 2_000_000),
  avgOutputTokens: numberField(0, 1_000_000),
  repeatedPrefixPct: numberField(0, 100),
  batchEligiblePct: numberField(0, 100),
});
export type LlmLine = z.infer<typeof llmLineSchema>;

/** Top level is checked loosely; each line is validated on its own so one bad line doesn't sink the rest. */
export const llmEnvelopeSchema = z.object({
  lines: z.array(z.unknown()),
  warnings: z.array(z.string()).optional(),
});

// ---------------------------------------------------------------------------
// JSON Schema sent to Gemini (responseJsonSchema). Built from the same constants
// as the Zod schema above; a test asserts the enums cannot drift apart.
// ---------------------------------------------------------------------------

const basisJson = { type: "string", enum: [...BASES] };

function numberFieldJson(description: string) {
  return {
    type: "object",
    description,
    properties: {
      value: { type: "number" },
      basis: basisJson,
      reason: { type: "string", description: "At most 15 words. Say what was assumed; 'Not stated' if unknown." },
    },
    required: ["value", "basis", "reason"],
  };
}
function enumFieldJson(values: readonly string[], description: string) {
  return {
    type: "object",
    description,
    properties: {
      value: { type: "string", enum: [...values, UNKNOWN] },
      basis: basisJson,
      reason: { type: "string", description: "At most 15 words. Say what was assumed; 'Not stated' if unknown." },
    },
    required: ["value", "basis", "reason"],
  };
}

export const GEMINI_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    lines: {
      type: "array",
      description: `One entry per distinct LLM workload, at most ${MAX_LINES}.`,
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "Short label for the workload, e.g. 'Support bot'." },
          provider: enumFieldJson(PROVIDER_IDS, "Provider of the model currently used."),
          model: enumFieldJson(MODEL_IDS, "Catalogue id of the model currently used."),
          taskType: enumFieldJson(TASK_TYPES, "What the workload does."),
          quality: enumFieldJson(QUALITY_REQUIREMENTS, "How much quality the user needs."),
          requestsPerMonth: numberFieldJson("Requests per month."),
          avgInputTokens: numberFieldJson("Average input tokens per request."),
          avgOutputTokens: numberFieldJson("Average output tokens per request."),
          repeatedPrefixPct: numberFieldJson("Percent (0-100) of input tokens that repeat across requests."),
          batchEligiblePct: numberFieldJson("Percent (0-100) of requests that can wait up to 24 hours."),
        },
        required: [
          "name",
          "provider",
          "model",
          "taskType",
          "quality",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "repeatedPrefixPct",
          "batchEligiblePct",
        ],
      },
    },
    warnings: {
      type: "array",
      description: "Short notes about anything ambiguous or ignored.",
      items: { type: "string" },
    },
  },
  required: ["lines"],
} as const;

// ---------------------------------------------------------------------------
// Conversion to editable drafts
// ---------------------------------------------------------------------------

export type DraftFieldKey =
  | "provider"
  | "modelId"
  | "taskType"
  | "quality"
  | "requestsPerMonth"
  | "avgInputTokens"
  | "avgOutputTokens"
  | "repeatedPrefixPct"
  | "batchEligiblePct";

/**
 * Attached to a draft field the user has not yet confirmed.
 *  - inferred: the model estimated it from hints in the description
 *  - default:  nothing was said, so a safe default was filled in
 *  - missing:  nothing was said and there is no safe default (user must enter it)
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

const NOT_STATED = "Not stated in your description.";

function note(basis: Basis, reason: string, fallbackKind: "default" | "missing"): FieldNote | undefined {
  if (basis === "stated") return undefined;
  if (basis === "inferred") return { kind: "inferred", reason: reason.trim() || "Estimated from your description." };
  return { kind: fallbackKind, reason: NOT_STATED };
}

function pickEnum<T extends string>(field: { value: string; basis: Basis }, allowed: readonly T[]): T | null {
  if (field.basis === "unknown") return null;
  return allowed.find((v) => v === field.value) ?? null;
}

/** Whole, positive-ish integer or null when the model said it does not know. */
function pickCount(field: { value: number; basis: Basis }, min: number): number | null {
  if (field.basis === "unknown") return null;
  const rounded = Math.round(field.value);
  return rounded >= min ? rounded : null;
}

export function lineToReview(line: LlmLine, id: string): ReviewLine {
  const base = createDraft(id);
  const notes: FieldNotes = {};

  // Model first: it is the source of truth for the provider when valid.
  const modelId = pickEnum(line.model, MODEL_IDS);
  const providerId = pickEnum<ProviderId>(line.provider, PROVIDER_IDS);
  let provider: ProviderId = base.provider;
  let resolvedModel = base.modelId;

  const found = modelId ? findModel(modelId) : undefined;
  if (found) {
    provider = found.provider;
    resolvedModel = found.id;
    const n = note(line.model.basis, line.model.reason, "default");
    if (n) notes.modelId = n;
    const pn = note(line.provider.basis, line.provider.reason, "default");
    if (pn && providerId === found.provider) notes.provider = pn;
    else if (n) notes.provider = n;
  } else if (providerId) {
    provider = providerId;
    resolvedModel = defaultModelFor(providerId).id;
    const pn = note(line.provider.basis, line.provider.reason, "default");
    if (pn) notes.provider = pn;
    notes.modelId = {
      kind: "default",
      reason: "No exact model was identified, so this provider's first listed model was selected. Please check it.",
    };
  } else {
    notes.provider = { kind: "default", reason: NOT_STATED };
    notes.modelId = { kind: "default", reason: "Model not identified. Please choose yours." };
  }

  const taskType: TaskType = pickEnum<TaskType>(line.taskType, TASK_TYPES) ?? base.taskType;
  const taskNote = note(line.taskType.basis, line.taskType.reason, "default");
  if (taskNote) notes.taskType = taskNote;

  const quality: QualityRequirement = pickEnum<QualityRequirement>(line.quality, QUALITY_REQUIREMENTS) ?? base.quality;
  const qualityNote = note(line.quality.basis, line.quality.reason, "default");
  if (qualityNote) notes.quality = qualityNote;

  const requests = pickCount(line.requestsPerMonth, 1);
  const input = pickCount(line.avgInputTokens, 1);
  const output = pickCount(line.avgOutputTokens, 0);
  const requestsNote = note(line.requestsPerMonth.basis, line.requestsPerMonth.reason, "missing");
  const inputNote = note(line.avgInputTokens.basis, line.avgInputTokens.reason, "missing");
  const outputNote = note(line.avgOutputTokens.basis, line.avgOutputTokens.reason, "missing");
  if (requestsNote) notes.requestsPerMonth = requestsNote;
  if (inputNote) notes.avgInputTokens = inputNote;
  if (outputNote) notes.avgOutputTokens = outputNote;
  // A value the model claimed to know but that fails our bounds must not look confirmed.
  if (requests === null && !notes.requestsPerMonth) notes.requestsPerMonth = { kind: "missing", reason: "The value was out of range." };
  if (input === null && !notes.avgInputTokens) notes.avgInputTokens = { kind: "missing", reason: "The value was out of range." };
  if (output === null && !notes.avgOutputTokens) notes.avgOutputTokens = { kind: "missing", reason: "The value was out of range." };

  const prefix = line.repeatedPrefixPct.basis === "unknown" ? 0 : Math.round(line.repeatedPrefixPct.value);
  const prefixNote = note(line.repeatedPrefixPct.basis, line.repeatedPrefixPct.reason, "default");
  if (prefixNote) notes.repeatedPrefixPct = prefixNote.kind === "default" ? { ...prefixNote, reason: "Not stated, so 0% is assumed (no caching savings)." } : prefixNote;

  const batch = line.batchEligiblePct.basis === "unknown" ? 0 : Math.round(line.batchEligiblePct.value);
  const batchNote = note(line.batchEligiblePct.basis, line.batchEligiblePct.reason, "default");
  if (batchNote) notes.batchEligiblePct = batchNote.kind === "default" ? { ...batchNote, reason: "Not stated, so 0% is assumed (no batch savings)." } : batchNote;

  return {
    draft: {
      ...base,
      name: line.name.trim().slice(0, 80),
      provider,
      modelId: resolvedModel,
      requestsPerMonth: requests,
      avgInputTokens: input,
      avgOutputTokens: output,
      taskType,
      quality,
      repeatedPrefixPct: prefix,
      batchEligiblePct: batch,
    },
    notes,
  };
}

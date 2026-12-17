import { z } from "zod";
import { PROVIDER_IDS, defaultModelFor, findModel } from "@/lib/catalog/models";

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = ["frontier", "good_enough", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification_extraction: "Classification / extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LABELS: Record<QualityRequirement, { title: string; hint: string }> = {
  frontier: { title: "Must stay frontier", hint: "Only top-tier models are acceptable." },
  good_enough: { title: "Good enough is fine", hint: "A solid mid-tier model is acceptable." },
  cheapest: { title: "Cheapest that works", hint: "Lowest cost wins if it handles the task." },
};

const modelIdSchema = z
  .string()
  .refine((id) => findModel(id) !== undefined, { message: "Unknown model" });

/**
 * A complete, valid workload line. This is the single schema used by the
 * manual form (to decide whether a line is ready to calculate) and by the
 * plain-English intake (to validate model output on the server).
 */
export const workloadLineSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().trim().max(80),
    provider: z.enum(PROVIDER_IDS),
    modelId: modelIdSchema,
    requestsPerMonth: z.number().int().positive().max(100_000_000_000),
    avgInputTokens: z.number().int().positive().max(2_000_000),
    avgOutputTokens: z.number().int().nonnegative().max(1_000_000),
    taskType: z.enum(TASK_TYPES),
    quality: z.enum(QUALITY_REQUIREMENTS),
    /** Share of input tokens that is a repeated prefix, 0-100. */
    repeatedPrefixPct: z.number().min(0).max(100),
    /** Share of requests that can wait up to 24 hours, 0-100. */
    batchEligiblePct: z.number().min(0).max(100),
  })
  .refine((line) => findModel(line.modelId)?.provider === line.provider, {
    message: "Model does not belong to the selected provider",
    path: ["modelId"],
  });

export type ValidWorkloadLine = z.infer<typeof workloadLineSchema>;

/** Editable draft: numeric fields are null until the user fills them in. */
export interface WorkloadDraft {
  id: string;
  name: string;
  provider: (typeof PROVIDER_IDS)[number];
  modelId: string;
  requestsPerMonth: number | null;
  avgInputTokens: number | null;
  avgOutputTokens: number | null;
  taskType: TaskType;
  quality: QualityRequirement;
  repeatedPrefixPct: number;
  batchEligiblePct: number;
}

export function createDraft(id: string): WorkloadDraft {
  const provider = PROVIDER_IDS[0];
  return {
    id,
    name: "",
    provider,
    modelId: defaultModelFor(provider).id,
    requestsPerMonth: null,
    avgInputTokens: null,
    avgOutputTokens: null,
    taskType: "chat",
    quality: "good_enough",
    repeatedPrefixPct: 0,
    batchEligiblePct: 0,
  };
}

export const FIELD_LABELS = {
  requestsPerMonth: "Requests per month",
  avgInputTokens: "Average input tokens",
  avgOutputTokens: "Average output tokens",
} as const;

/** Names the required fields that are still missing or invalid for a draft. */
export function missingFields(draft: WorkloadDraft): string[] {
  const result = workloadLineSchema.safeParse(draft);
  if (result.success) return [];
  const keys = new Set(result.error.issues.map((issue) => String(issue.path[0])));
  const missing: string[] = [];
  if (keys.has("requestsPerMonth")) missing.push(FIELD_LABELS.requestsPerMonth);
  if (keys.has("avgInputTokens")) missing.push(FIELD_LABELS.avgInputTokens);
  if (keys.has("avgOutputTokens")) missing.push(FIELD_LABELS.avgOutputTokens);
  if (keys.has("modelId")) missing.push("Model");
  return missing;
}

export function isComplete(draft: WorkloadDraft): boolean {
  return workloadLineSchema.safeParse(draft).success;
}

function asNumberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function clampPct(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}

/**
 * Repairs one draft read back from localStorage. Anything unrecognisable falls
 * back to a safe default so stale or tampered storage can never crash the form.
 */
export function sanitizeDraft(raw: unknown, fallbackId: string): WorkloadDraft | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const base = createDraft(typeof r.id === "string" && r.id ? r.id : fallbackId);

  const provider = PROVIDER_IDS.find((p) => p === r.provider) ?? base.provider;
  const model = typeof r.modelId === "string" ? findModel(r.modelId) : undefined;
  const modelId = model && model.provider === provider ? model.id : defaultModelFor(provider).id;

  return {
    ...base,
    name: typeof r.name === "string" ? r.name.slice(0, 80) : "",
    provider,
    modelId,
    requestsPerMonth: asNumberOrNull(r.requestsPerMonth),
    avgInputTokens: asNumberOrNull(r.avgInputTokens),
    avgOutputTokens: asNumberOrNull(r.avgOutputTokens),
    taskType: TASK_TYPES.find((t) => t === r.taskType) ?? base.taskType,
    quality: QUALITY_REQUIREMENTS.find((q) => q === r.quality) ?? base.quality,
    repeatedPrefixPct: clampPct(r.repeatedPrefixPct),
    batchEligiblePct: clampPct(r.batchEligiblePct),
  };
}

export function sanitizeLines(raw: unknown): WorkloadDraft[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const lines: WorkloadDraft[] = [];
  raw.slice(0, 20).forEach((item, index) => {
    const draft = sanitizeDraft(item, `restored-${index}`);
    if (draft && !seen.has(draft.id)) {
      seen.add(draft.id);
      lines.push(draft);
    }
  });
  return lines;
}

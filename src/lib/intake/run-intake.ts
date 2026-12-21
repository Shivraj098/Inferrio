import { MAX_INPUT_CHARS, MAX_LINES, REQUEST_TIMEOUT_MS } from "./config";
import type { ReviewLine } from "@/lib/workload/notes";
import type { Usage } from "./budget";
import { llmEnvelopeSchema, llmLineSchema, lineToReview } from "./output-schema";
import { normaliseDescription } from "./prompt";

export type IntakeErrorCode =
  | "bad_request"
  | "empty_input"
  | "too_long"
  | "ai_unavailable"
  | "guard_unavailable"
  | "rate_limited"
  | "budget_exhausted"
  | "provider_quota"
  | "timeout"
  | "provider_error"
  | "invalid_output"
  | "no_workloads";

const HTTP_STATUS: Record<IntakeErrorCode, number> = {
  bad_request: 400,
  empty_input: 400,
  too_long: 400,
  ai_unavailable: 503,
  guard_unavailable: 503,
  rate_limited: 429,
  budget_exhausted: 503,
  provider_quota: 503,
  timeout: 504,
  provider_error: 502,
  invalid_output: 502,
  no_workloads: 422,
};

/** Messages are written for end users; each one ends by pointing at the manual form. */
const MESSAGES: Record<IntakeErrorCode, string> = {
  bad_request: "That request could not be read. Please fill in the form below instead.",
  empty_input: "Describe your workload first, or fill in the form below.",
  too_long: `That description is too long. Please keep it under ${MAX_INPUT_CHARS} characters, or fill in the form below.`,
  ai_unavailable: "Plain-English intake is switched off right now. Please fill in the form below.",
  guard_unavailable: "Plain-English intake is temporarily unavailable. Please fill in the form below.",
  rate_limited: "You have used intake a lot in a short time. Please wait a few minutes, or fill in the form below.",
  budget_exhausted: "Plain-English intake has reached its daily limit. Please fill in the form below.",
  provider_quota: "The AI service is at capacity right now. Please fill in the form below.",
  timeout: "The AI took too long to answer. Please try again, or fill in the form below.",
  provider_error: "The AI service had a problem. Please try again, or fill in the form below.",
  invalid_output: "The AI returned something we couldn't safely use. Please fill in the form below.",
  no_workloads: "We couldn't find an LLM workload in that description. Try adding the model, volume and task, or fill in the form below.",
};

export class IntakeError extends Error {
  readonly code: IntakeErrorCode;
  readonly status: number;
  readonly retryAfterSec?: number;
  constructor(code: IntakeErrorCode, retryAfterSec?: number) {
    super(MESSAGES[code]);
    this.name = "IntakeError";
    this.code = code;
    this.status = HTTP_STATUS[code];
    this.retryAfterSec = retryAfterSec;
  }
}

export interface IntakeResult {
  lines: ReviewLine[];
  warnings: string[];
}

export interface GenerateResult {
  text: string;
  /** Tokens the call used, when the provider reports them. */
  usage?: Usage;
}

export interface Admission {
  /** Called once the model call is over, with the usage if it is known. */
  settle?: (usage?: Usage) => Promise<void>;
}

export interface IntakeDeps {
  /** Sends the description to the model and returns its raw text. Must honour `signal`. */
  generate: (description: string, signal: AbortSignal) => Promise<string | GenerateResult>;
  /** Runs after input validation and before any model call (rate limit, budget). Throw IntakeError to refuse. */
  admit?: () => Promise<Admission | void>;
  newId?: () => string;
  timeoutMs?: number;
}

function stripFences(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced?.[1] ?? trimmed;
}

function classifyProviderError(err: unknown): IntakeError {
  if (err instanceof IntakeError) return err;
  const e = err as { name?: string; status?: number; code?: number | string; message?: string } | null;
  if (e?.name === "TimeoutError" || e?.name === "AbortError") return new IntakeError("timeout");
  const status = typeof e?.status === "number" ? e.status : typeof e?.code === "number" ? e.code : undefined;
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(e?.message ?? "")) return new IntakeError("provider_quota");
  return new IntakeError("provider_error");
}

async function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new IntakeError("timeout"));
    }, ms);
  });
  try {
    return await Promise.race([run(controller.signal), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** A failure to settle the budget must never turn a good answer into an error. */
async function settleQuietly(admission: Admission | void, usage?: Usage): Promise<void> {
  try {
    await admission?.settle?.(usage);
  } catch {
    // The reservation stays as made, which is the safe side.
  }
}

/** Parses and validates raw model text. Exposed for direct testing of the validation layer. */
export function parseModelOutput(text: string, newId: () => string): IntakeResult {
  let json: unknown;
  try {
    json = JSON.parse(stripFences(text));
  } catch {
    throw new IntakeError("invalid_output");
  }
  const envelope = llmEnvelopeSchema.safeParse(json);
  if (!envelope.success) throw new IntakeError("invalid_output");

  const warnings = [...(envelope.data.warnings ?? [])].slice(0, 5).map((w) => w.slice(0, 200));
  const rawLines = envelope.data.lines;
  if (rawLines.length > MAX_LINES) warnings.push(`Only the first ${MAX_LINES} workloads were kept.`);

  const lines: ReviewLine[] = [];
  rawLines.slice(0, MAX_LINES).forEach((raw, index) => {
    const parsed = llmLineSchema.safeParse(raw);
    if (parsed.success) lines.push(lineToReview(parsed.data, newId()));
    else warnings.push(`Workload ${index + 1} was skipped because the AI returned invalid values for it.`);
  });

  if (lines.length === 0) {
    throw new IntakeError(rawLines.length === 0 ? "no_workloads" : "invalid_output");
  }
  return { lines, warnings };
}

export async function runIntake(raw: unknown, deps: IntakeDeps): Promise<IntakeResult> {
  if (typeof raw !== "string") throw new IntakeError("bad_request");
  const description = normaliseDescription(raw);
  if (description.length === 0) throw new IntakeError("empty_input");
  if (description.length > MAX_INPUT_CHARS) throw new IntakeError("too_long");

  const admission = deps.admit ? await deps.admit() : undefined;

  let generated: string | GenerateResult;
  try {
    generated = await withTimeout((signal) => deps.generate(description, signal), deps.timeoutMs ?? REQUEST_TIMEOUT_MS);
  } catch (err) {
    await settleQuietly(admission);
    throw classifyProviderError(err);
  }
  const { text, usage } = typeof generated === "string" ? { text: generated, usage: undefined } : generated;
  await settleQuietly(admission, usage);
  return parseModelOutput(text, deps.newId ?? (() => crypto.randomUUID()));
}

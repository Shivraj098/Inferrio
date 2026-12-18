import { MODELS } from "@/lib/catalog/models";
import { BASES } from "./output-schema";

type Field<T> = { value: T; basis: (typeof BASES)[number]; reason: string };
const f = <T>(value: T, basis: Field<T>["basis"] = "stated", reason = ""): Field<T> => ({ value, basis, reason });

/** A well-formed model response line, used by tests only. */
export function validLine(overrides: Record<string, unknown> = {}) {
  const model = MODELS[0]!;
  return {
    name: "Support bot",
    provider: f(model.provider),
    model: f(model.id),
    taskType: f("chat"),
    quality: f("unknown", "unknown", "Not stated"),
    requestsPerMonth: f(40_000),
    avgInputTokens: f(3_000, "inferred", "Long system prompt assumed"),
    avgOutputTokens: f(400, "inferred", "Typical chat reply"),
    repeatedPrefixPct: f(50, "inferred", "Long fixed system prompt"),
    batchEligiblePct: f(0, "inferred", "Interactive chat"),
    ...overrides,
  };
}

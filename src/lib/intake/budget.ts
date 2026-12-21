import { getPricing } from "@/lib/engine/pricing";
import type { RpcClientLike } from "@/lib/report/limiter";
import { DEFAULT_GEMINI_MODEL, MAX_INPUT_CHARS, MAX_OUTPUT_TOKENS } from "./config";
import { SYSTEM_PROMPT } from "./prompt";

/** The hard ceiling on what a day of intake may cost: $5, in micro-dollars. */
export const DAILY_BUDGET_MICRO_USD = 5_000_000;

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

export interface BudgetLedger {
  /** Atomically reserves `amountMicro` for `day` if the day's total stays within `capMicro`. */
  reserve(day: string, amountMicro: number, capMicro: number): Promise<boolean>;
  /** Replaces a reservation with the call's actual cost. */
  settle(day: string, reservedMicro: number, actualMicro: number): Promise<void>;
}

/**
 * Prices used to cost a call. The default model is priced from the verified
 * table; if another model is configured, the most expensive Gemini price is
 * used so the cap errs on the safe side.
 */
function priceFor(model: string) {
  return getPricing(model === DEFAULT_GEMINI_MODEL ? "google-gemini-3-5-flash-lite" : "google-gemini-4-carbon");
}

/** Worst-case cost of one call: a long prompt plus a full-length answer. One token per two characters is deliberately pessimistic. */
export function estimateWorstCaseMicroUsd(model: string): number {
  const p = priceFor(model);
  const inputTokens = Math.ceil((SYSTEM_PROMPT.length + MAX_INPUT_CHARS) / 2);
  // USD per 1M tokens equals micro-dollars per token.
  return Math.ceil(inputTokens * p.inputPerM + MAX_OUTPUT_TOKENS * p.outputPerM);
}

export function actualMicroUsd(model: string, usage: Usage): number {
  const p = priceFor(model);
  return Math.ceil(usage.inputTokens * p.inputPerM + usage.outputTokens * p.outputPerM);
}

export function createSupabaseLedger(client: RpcClientLike): BudgetLedger {
  return {
    async reserve(day, amountMicro, capMicro) {
      const { data, error } = await client.rpc("reserve_llm_budget", { p_day: day, p_amount: amountMicro, p_cap: capMicro });
      if (error) throw new Error("budget reserve failed");
      const row = (Array.isArray(data) ? data[0] : data) as { allowed?: boolean } | null;
      if (!row || typeof row.allowed !== "boolean") throw new Error("budget reserve returned no result");
      return row.allowed;
    },
    async settle(day, reservedMicro, actualMicro) {
      const { error } = await client.rpc("settle_llm_budget", { p_day: day, p_reserved: reservedMicro, p_actual: actualMicro });
      if (error) throw new Error("budget settle failed");
    },
  };
}

const globalForBudget = globalThis as typeof globalThis & { __inferrioDevBudget?: Map<string, number> };

/** Development only: a per-process ledger with the same rules. */
export function createMemoryLedger(totals: Map<string, number> = (globalForBudget.__inferrioDevBudget ??= new Map())): BudgetLedger {
  return {
    async reserve(day, amountMicro, capMicro) {
      const current = totals.get(day) ?? 0;
      if (amountMicro > capMicro || current + amountMicro > capMicro) return false;
      totals.set(day, current + amountMicro);
      return true;
    },
    async settle(day, reservedMicro, actualMicro) {
      totals.set(day, Math.max(0, (totals.get(day) ?? 0) - reservedMicro + actualMicro));
    },
  };
}

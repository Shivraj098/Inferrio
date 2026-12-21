import { createHash } from "node:crypto";
import type { RateLimiter } from "@/lib/report/limiter";
import { actualMicroUsd, DAILY_BUDGET_MICRO_USD, estimateWorstCaseMicroUsd, type BudgetLedger, type Usage } from "./budget";

export type GuardRefusal = "rate_limited" | "budget_exhausted" | "guard_unavailable";
export type GuardDecision =
  | { ok: true; /** Corrects the reservation to the real cost once the call is done. */ settle: (usage?: Usage) => Promise<void> }
  | { ok: false; code: GuardRefusal; retryAfterSec?: number };

export interface IntakeGuard {
  check(ipHash: string): Promise<GuardDecision>;
}

/** Intake requests allowed per IP in each window. */
export const INTAKE_MAX_PER_WINDOW = 8;
export const INTAKE_WINDOW_SECONDS = 600;

/** Hashes an IP with a salt so raw addresses are never stored or logged. */
export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Only platform-set headers are trusted. On Vercel the platform overwrites
 * x-forwarded-for, so its first entry is the real client. Elsewhere that header
 * is client-controlled, so it is ignored.
 */
export function getClientIp(headers: Headers, env: Record<string, string | undefined> = process.env): string {
  const vercel = headers.get("x-vercel-forwarded-for");
  if (vercel) return vercel.split(",")[0]?.trim() || "unknown";
  const real = headers.get("x-real-ip");
  if (real && env.VERCEL) return real.trim();
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded && env.VERCEL) return forwarded.split(",")[0]?.trim() || "unknown";
  return "unknown";
}

/**
 * Two checks before any model call: a per-IP limit, then a reservation against
 * the day's $5 budget. The reservation is the call's worst-case cost, taken
 * atomically, so concurrent requests can never overspend; it is corrected to
 * the real cost afterwards. If either check cannot be made, the call is refused.
 */
export function createIntakeGuard(options: { limiter: RateLimiter; ledger: BudgetLedger; model: string; now?: () => Date }): IntakeGuard {
  const reserveMicro = estimateWorstCaseMicroUsd(options.model);
  return {
    async check(ipHash) {
      try {
        const limit = await options.limiter.check("intake", ipHash, INTAKE_MAX_PER_WINDOW, INTAKE_WINDOW_SECONDS);
        if (!limit.ok) return { ok: false, code: "rate_limited", retryAfterSec: limit.retryAfterSec };

        const day = (options.now?.() ?? new Date()).toISOString().slice(0, 10);
        const allowed = await options.ledger.reserve(day, reserveMicro, DAILY_BUDGET_MICRO_USD);
        if (!allowed) return { ok: false, code: "budget_exhausted" };

        return {
          ok: true,
          settle: async (usage) => {
            // Without usage figures the full worst-case reservation stands, which is the safe side.
            if (!usage) return;
            try {
              await options.ledger.settle(day, reserveMicro, actualMicroUsd(options.model, usage));
            } catch {
              console.error("[intake] budget settle failed");
            }
          },
        };
      } catch {
        return { ok: false, code: "guard_unavailable" };
      }
    },
  };
}

const failClosed: IntakeGuard = {
  async check() {
    return { ok: false, code: "guard_unavailable" };
  },
};

/** With no shared limiter or ledger there is no way to enforce the cap, so intake stays off. */
export function buildIntakeGuard(deps: { limiter: RateLimiter | null; ledger: BudgetLedger | null; model: string; now?: () => Date }): IntakeGuard {
  if (!deps.limiter || !deps.ledger) return failClosed;
  return createIntakeGuard({ limiter: deps.limiter, ledger: deps.ledger, model: deps.model, now: deps.now });
}

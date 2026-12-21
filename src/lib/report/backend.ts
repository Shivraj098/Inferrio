import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createMemoryLedger, createSupabaseLedger, type BudgetLedger } from "@/lib/intake/budget";
import { createConsoleMailer, createResendMailer, type Mailer } from "@/lib/email/mailer";
import { createMemoryLeadStore, createSupabaseLeadStore, type LeadClientLike, type LeadStore } from "@/lib/leads/store";
import { createMemoryRateLimiter, createSupabaseRateLimiter, type RateLimiter, type RpcClientLike } from "./limiter";
import { createMemoryReportStore, createSupabaseReportStore, type ReportStore, type SupabaseLike } from "./store";

export interface Backend {
  store: ReportStore | null;
  limiter: RateLimiter | null;
  leads: LeadStore | null;
  mailer: Mailer | null;
  ledger: BudgetLedger | null;
}

/** Real email only when a provider key and sender address are both configured. */
function mailerFrom(env: Record<string, string | undefined>): Mailer | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim();
  return apiKey && from ? createResendMailer({ apiKey, from }) : null;
}

let cached: Backend | undefined;
let memoryLimiter: RateLimiter | undefined;

/**
 * Chooses where reports live. With Supabase configured, the shared Postgres
 * store and limiter are used. Without it, local development gets in-memory
 * stand-ins; a production build with no database fails closed (sharing off).
 */
export function getBackend(env: Record<string, string | undefined> = process.env): Backend {
  if (cached) return cached;
  const url = env.SUPABASE_URL?.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (url && key) {
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    cached = {
      store: createSupabaseReportStore(client as unknown as SupabaseLike),
      limiter: createSupabaseRateLimiter(client as unknown as RpcClientLike),
      leads: createSupabaseLeadStore(client as unknown as LeadClientLike),
      mailer: mailerFrom(env),
      ledger: createSupabaseLedger(client as unknown as RpcClientLike),
    };
  } else if (env.NODE_ENV !== "production") {
    memoryLimiter ??= createMemoryRateLimiter();
    cached = { store: createMemoryReportStore(), limiter: memoryLimiter, leads: createMemoryLeadStore(), mailer: mailerFrom(env) ?? createConsoleMailer(), ledger: createMemoryLedger() };
  } else {
    cached = { store: null, limiter: null, leads: null, mailer: null, ledger: null };
  }
  return cached;
}

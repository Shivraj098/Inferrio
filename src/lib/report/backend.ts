import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createMemoryRateLimiter, createSupabaseRateLimiter, type RateLimiter, type RpcClientLike } from "./limiter";
import { createMemoryReportStore, createSupabaseReportStore, type ReportStore, type SupabaseLike } from "./store";

export interface Backend {
  store: ReportStore | null;
  limiter: RateLimiter | null;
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
    };
  } else if (env.NODE_ENV !== "production") {
    memoryLimiter ??= createMemoryRateLimiter();
    cached = { store: createMemoryReportStore(), limiter: memoryLimiter };
  } else {
    cached = { store: null, limiter: null };
  }
  return cached;
}

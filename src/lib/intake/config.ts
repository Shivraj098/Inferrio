/**
 * Plain-English intake limits. These bound cost and latency of the only
 * LLM-backed feature in the app.
 */
export const MAX_INPUT_CHARS = 1_500;
/** Hard cap on the raw request body, checked before JSON parsing. */
export const MAX_BODY_CHARS = 6_000;
export const MAX_LINES = 6;
export const MAX_OUTPUT_TOKENS = 4_096;
export const REQUEST_TIMEOUT_MS = 20_000;

/** Verified 2026-12-17: stable model code, structured outputs supported, free tier available. */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

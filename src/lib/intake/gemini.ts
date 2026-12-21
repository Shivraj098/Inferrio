import "server-only";
import { GoogleGenAI } from "@google/genai";
import { DEFAULT_GEMINI_MODEL, MAX_OUTPUT_TOKENS } from "./config";
import type { GenerateResult } from "./run-intake";
import { GEMINI_RESPONSE_SCHEMA } from "./output-schema";
import { SYSTEM_PROMPT, buildUserContent } from "./prompt";

/**
 * Builds the function that calls Gemini. Temperature is intentionally not set:
 * Google documents that custom sampling values are ignored on this model.
 */
export function createGeminiGenerate(apiKey: string, model: string = DEFAULT_GEMINI_MODEL) {
  const ai = new GoogleGenAI({ apiKey });
  return async (description: string, signal: AbortSignal): Promise<GenerateResult> => {
    const response = await ai.models.generateContent({
      model,
      contents: buildUserContent(description),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: GEMINI_RESPONSE_SCHEMA,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        abortSignal: signal,
      },
    });
    const meta = response.usageMetadata;
    const usage =
      meta && typeof meta.promptTokenCount === "number"
        ? { inputTokens: meta.promptTokenCount, outputTokens: (meta.candidatesTokenCount ?? 0) + (meta.thoughtsTokenCount ?? 0) }
        : undefined;
    return { text: response.text ?? "", usage };
  };
}

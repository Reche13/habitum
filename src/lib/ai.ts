import "server-only";
import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";

/** The cheapest tier, to stay inside a free quota. The second is only tried when the first is unavailable. */
const MODELS = process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];

export class AiError extends Error {
  constructor(readonly reason: "disabled" | "quota" | "failed") {
    super(`AI request ${reason}`);
  }
}

export function aiEnabled() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function generateJson(instructions: string, input: string, schema: z.ZodType): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiError("disabled");
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 15_000, retryOptions: { attempts: 1 } } });
  const jsonSchema: Record<string, unknown> = { ...z.toJSONSchema(schema) };
  delete jsonSchema.$schema;

  let reason: AiError["reason"] = "failed";
  for (const model of MODELS) {
    let output: string | undefined;
    try {
      const response = await ai.models.generateContent({
        model,
        contents: input,
        config: {
          systemInstruction: instructions,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          maxOutputTokens: 200,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });
      output = response.text;
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined;
      console.error("Gemini request failed", model, status ?? (error instanceof Error ? error.name : "unknown"));
      if (status === 429) reason = "quota";
      if (status === 429 || status === 503 || status === 404) continue;
      break;
    }
    try {
      return JSON.parse(output ?? "");
    } catch {
      console.error("Gemini returned invalid JSON");
      throw new AiError("failed");
    }
  }
  throw new AiError(reason);
}

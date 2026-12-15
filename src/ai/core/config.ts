import { AIError } from "./errors";
import type { RuntimeEnvironment } from "./types";

export type AIConfig = { provider: string; geminiApiKey: string | undefined; geminiModel: string };

export function readAIConfig(env: RuntimeEnvironment): AIConfig {
  const provider = (env["AI_PROVIDER"] ?? "gemini").trim().toLowerCase();
  if (!provider) throw new AIError("configuration_error", "AI_PROVIDER is empty");
  const geminiModel = env["GEMINI_MODEL"]?.trim();
  return {
    provider,
    geminiApiKey: env["GEMINI_API_KEY"]?.trim() || undefined,
    geminiModel: geminiModel || "",
  };
}

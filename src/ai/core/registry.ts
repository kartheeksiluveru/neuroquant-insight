import { AIError } from "./errors";
import type { ModelProvider, RuntimeEnvironment } from "./types";
import { readAIConfig } from "./config";
import { GeminiProvider } from "../providers/gemini/adapter";

export type ProviderFactory = (env: RuntimeEnvironment) => ModelProvider;

export function createProviderRegistry(
  factories: Record<string, ProviderFactory> = {
    gemini: (env) => {
      const config = readAIConfig(env);
      if (!config.geminiApiKey)
        throw new AIError("configuration_error", "GEMINI_API_KEY is missing");
      if (!config.geminiModel) throw new AIError("configuration_error", "GEMINI_MODEL is missing");
      return new GeminiProvider({ apiKey: config.geminiApiKey, model: config.geminiModel });
    },
  },
) {
  return {
    get(env: RuntimeEnvironment): ModelProvider {
      const config = readAIConfig(env);
      const factory = factories[config.provider];
      if (!factory)
        throw new AIError("configuration_error", `Unsupported AI_PROVIDER: ${config.provider}`);
      return factory(env);
    },
  };
}

export const providerRegistry = createProviderRegistry();

import { AIError } from "../../core/errors";
import type {
  GenerationRequest,
  GenerationResponse,
  ModelProvider,
  ProviderHealth,
} from "../../core/types";

const API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
type GeminiOptions = { apiKey: string; model: string; fetcher?: typeof fetch };

export class GeminiProvider implements ModelProvider {
  readonly id = "gemini";
  readonly model: string;
  private readonly apiKey: string;
  private readonly fetcher: typeof fetch;

  constructor(options: GeminiOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model;
    this.fetcher = options.fetcher ?? fetch;
  }

  async generate(request: GenerationRequest): Promise<GenerationResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), request.timeoutMs ?? 20_000);
    try {
      const body: Record<string, unknown> = {
        model: this.model,
        input: request.input,
        system_instruction: request.systemInstruction,
        store: false,
        generation_config: {
          temperature: request.temperature ?? 0.2,
          max_output_tokens: request.maxOutputTokens ?? 4096,
        },
      };
      if (request.responseSchema) {
        body["response_format"] = {
          type: "text",
          mime_type: "application/json",
          schema: request.responseSchema,
        };
      }
      const response = await this.fetcher(API_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": this.apiKey,
          "Api-Revision": "2026-05-20",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!response.ok) {
        const code =
          response.status === 401 || response.status === 403
            ? "authentication_error"
            : response.status === 429
              ? "rate_limit"
              : response.status >= 500
                ? "provider_unavailable"
                : "invalid_response";
        throw new AIError(code, `Gemini HTTP ${response.status}`);
      }
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new AIError("invalid_response", "Invalid Gemini JSON envelope");
      }
      if (!payload || typeof payload !== "object")
        throw new AIError("invalid_response", "Gemini envelope is not an object");
      const data = payload as Record<string, unknown>;
      if (typeof data["status"] === "string" && data["status"] !== "completed")
        throw new AIError("invalid_response", `Gemini interaction status: ${data["status"]}`);
      const text = extractOutputText(data);
      if (!text) throw new AIError("invalid_response", "Gemini response contains no text output");
      const usageValue = data["usage"];
      const usageRaw =
        usageValue && typeof usageValue === "object"
          ? (usageValue as Record<string, unknown>)
          : undefined;
      const inputTokens = number(usageRaw?.["total_input_tokens"]);
      const outputTokens = number(usageRaw?.["total_output_tokens"]);
      const totalTokens = number(usageRaw?.["total_tokens"]);
      return {
        text,
        providerId: this.id,
        model: typeof data["model"] === "string" ? data["model"] : this.model,
        ...(typeof data["id"] === "string" ? { requestId: data["id"] } : {}),
        ...(usageRaw
          ? {
              usage: {
                ...(inputTokens !== undefined ? { inputTokens } : {}),
                ...(outputTokens !== undefined ? { outputTokens } : {}),
                ...(totalTokens !== undefined ? { totalTokens } : {}),
              },
            }
          : {}),
      };
    } catch (error) {
      if (error instanceof AIError) throw error;
      if (error && typeof error === "object" && "name" in error && error.name === "AbortError")
        throw new AIError("timeout", "Gemini request aborted at timeout");
      throw new AIError(
        "network_error",
        error instanceof Error ? error.message : "Gemini network failure",
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async checkConnectivity(): Promise<ProviderHealth> {
    const started = Date.now();
    const checkedAt = new Date().toISOString();
    const response = await this.generate({
      systemInstruction: "Return the exact JSON object requested. Do not add other text.",
      input: 'Connectivity check. Return {"ok":true}.',
      responseSchema: { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"] },
      maxOutputTokens: 32,
      timeoutMs: 10_000,
    });
    let parsed: unknown;
    try {
      parsed = JSON.parse(response.text);
    } catch {
      throw new AIError("invalid_response", "Gemini health response was not JSON");
    }
    if (!parsed || typeof parsed !== "object" || (parsed as { ok?: unknown }).ok !== true) {
      throw new AIError("invalid_response", "Gemini health response did not confirm connectivity");
    }
    return {
      provider: this.id,
      model: this.model,
      connected: true,
      responseTimeMs: Date.now() - started,
      checkedAt,
    };
  }
}

function number(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function extractOutputText(payload: Record<string, unknown>): string | undefined {
  if (typeof payload["output_text"] === "string") return payload["output_text"];
  if (!Array.isArray(payload["steps"])) return undefined;
  const chunks: string[] = [];
  for (const step of payload["steps"]) {
    if (!step || typeof step !== "object") continue;
    const content = (step as Record<string, unknown>)["content"];
    if (!Array.isArray(content)) continue;
    for (const item of content) {
      if (
        item &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>)["text"] === "string"
      )
        chunks.push((item as { text: string }).text);
    }
  }
  return chunks.join("") || undefined;
}

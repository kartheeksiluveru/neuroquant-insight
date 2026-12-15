export type AIErrorCode =
  | "configuration_error"
  | "authentication_error"
  | "rate_limit"
  | "provider_unavailable"
  | "timeout"
  | "network_error"
  | "invalid_response"
  | "output_validation"
  | "invalid_input"
  | "request_too_large"
  | "internal_error";

const publicMessages: Record<AIErrorCode, string> = {
  configuration_error: "AI provider is not configured.",
  authentication_error: "AI provider authentication failed.",
  rate_limit: "AI provider rate limit reached. Try again later.",
  provider_unavailable: "AI provider is temporarily unavailable.",
  timeout: "AI provider request timed out.",
  network_error: "Could not reach the AI provider.",
  invalid_response: "AI provider returned an invalid response.",
  output_validation: "AI provider output did not match the required format.",
  invalid_input: "Request data is invalid.",
  request_too_large: "Request exceeds the configured limits.",
  internal_error: "AI request could not be completed.",
};

export class AIError extends Error {
  readonly code: AIErrorCode;
  readonly diagnostic: string | undefined;

  constructor(code: AIErrorCode, diagnostic?: string) {
    super(publicMessages[code]);
    this.name = "AIError";
    this.code = code;
    this.diagnostic = diagnostic;
  }

  toPublicJSON() {
    return { code: this.code, message: this.message };
  }
}

export function normalizeAIError(error: unknown): AIError {
  if (error instanceof AIError) return error;
  return new AIError("internal_error", error instanceof Error ? error.message : "Unknown error");
}

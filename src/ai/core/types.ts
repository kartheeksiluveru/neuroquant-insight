export type TokenUsage = {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
};

export type GenerationRequest = {
  systemInstruction: string;
  input: string;
  responseSchema?: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
};

export type GenerationResponse = {
  text: string;
  providerId: string;
  model: string;
  usage?: TokenUsage;
  requestId?: string;
};

export type ProviderHealth = {
  provider: string;
  model: string;
  connected: boolean;
  responseTimeMs: number;
  checkedAt: string;
};

export interface ModelProvider {
  readonly id: string;
  readonly model: string;
  generate(request: GenerationRequest): Promise<GenerationResponse>;
  checkConnectivity(): Promise<ProviderHealth>;
}

export type RuntimeEnvironment = Record<string, string | undefined>;

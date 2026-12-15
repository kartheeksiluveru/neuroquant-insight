import { AIError, normalizeAIError } from "./core/errors";
import type { ModelProvider, RuntimeEnvironment } from "./core/types";
import { providerRegistry } from "./core/registry";
import { runInfluenceReview } from "./workflows/influence-review";
import { runMasterAnalysis } from "./workflows/master-analysis";
import { InfluenceReviewInputSchema, MasterAnalysisInputSchema } from "./validation/schemas";

const DEFAULT_MAX_BODY_BYTES = 512 * 1024;
const DEFAULT_MAX_RECORDS = 200;
const noStore = { "Cache-Control": "no-store" };
type ProviderFactory = (env: RuntimeEnvironment) => ModelProvider;

export function runtimeEnvironment(): RuntimeEnvironment {
  const workerEnv = (globalThis as typeof globalThis & { __env__?: RuntimeEnvironment }).__env__;
  const processEnv = typeof process !== "undefined" ? process.env : {};
  return workerEnv ? { ...processEnv, ...workerEnv } : processEnv;
}

export function createAIHttpHandlers(
  getProvider: ProviderFactory = (env) => providerRegistry.get(env),
) {
  let healthCache:
    { expiresAt: number; value: Record<string, unknown>; status: number } | undefined;

  return {
    async health(request: Request) {
      const env = runtimeEnvironment();
      if (!(await authorized(request, env))) return unauthorized();
      if (healthCache && healthCache.expiresAt > Date.now())
        return Response.json(healthCache.value, { status: healthCache.status, headers: noStore });
      const started = Date.now();
      try {
        const health = await getProvider(env).checkConnectivity();
        healthCache = { expiresAt: Date.now() + 30_000, value: health, status: 200 };
        return Response.json(health, { headers: noStore });
      } catch (error) {
        const aiError = normalizeAIError(error);
        logFailure("AI health check failed", aiError);
        const configError =
          aiError.code === "configuration_error" || aiError.code === "authentication_error";
        const status = configError ? 503 : 502;
        const value = {
          provider: safeProviderName(env),
          model: env["GEMINI_MODEL"]?.trim() || "unconfigured",
          connected: false,
          responseTimeMs: Date.now() - started,
          checkedAt: new Date().toISOString(),
          error_code: aiError.code,
          error: aiError.toPublicJSON(),
        };
        healthCache = { expiresAt: Date.now() + 30_000, value, status };
        return Response.json(value, { status, headers: noStore });
      }
    },
    async influenceReview(request: Request) {
      const env = runtimeEnvironment();
      if (!(await authorized(request, env))) return unauthorized();
      return execute(
        request,
        InfluenceReviewInputSchema,
        getProvider,
        env,
        "AI_INFLUENCE_REVIEW_TIMEOUT_MS",
        async (body, provider, timeoutMs) => runInfluenceReview(body, provider, { timeoutMs }),
      );
    },
    async masterAnalysis(request: Request) {
      const env = runtimeEnvironment();
      if (!(await authorized(request, env))) return unauthorized();
      return execute(
        request,
        MasterAnalysisInputSchema,
        getProvider,
        env,
        "AI_MASTER_ANALYSIS_TIMEOUT_MS",
        async (body, provider, timeoutMs) => runMasterAnalysis(body, provider, { timeoutMs }),
      );
    },
  };
}

async function authorized(request: Request, env: RuntimeEnvironment): Promise<boolean> {
  const configured = env["INTERNAL_API_KEY"]?.trim();
  const provided = (request.headers.get("x-internal-key") ?? "").slice(0, 1024);
  // Hash both values to fixed-size digests, then compare every digest byte without an early exit.
  // A fixed dummy key keeps the comparison path present when configuration is missing.
  const [expected, actual] = await Promise.all([
    digest(configured || "neuroquant-internal-key-not-configured"),
    digest(provided),
  ]);
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1)
    difference |= expected[index]! ^ actual[index]!;
  return Boolean(configured && provided.length <= 1024 && provided.length > 0 && difference === 0);
}

async function digest(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

function unauthorized(): Response {
  return Response.json({ error: "Unauthorized" }, { status: 401, headers: noStore });
}

async function execute(
  request: Request,
  schema: { safeParse: (value: unknown) => { success: boolean; data?: unknown } },
  getProvider: ProviderFactory,
  env: RuntimeEnvironment,
  timeoutName: string,
  run: (body: unknown, provider: ModelProvider, timeoutMs: number) => Promise<unknown>,
): Promise<Response> {
  try {
    const maxBodyBytes = positiveInteger(
      env["AI_MAX_REQUEST_BYTES"],
      DEFAULT_MAX_BODY_BYTES,
      10 * 1024 * 1024,
    );
    const rawBody = await readBoundedJSON(request, maxBodyBytes);
    const parsed = schema.safeParse(rawBody);
    if (!parsed.success) throw new AIError("invalid_input", "Request failed schema validation");
    enforceRecordLimit(
      parsed.data,
      positiveInteger(env["AI_MAX_RECORDS"], DEFAULT_MAX_RECORDS, 1000),
    );
    const result = await run(
      parsed.data,
      getProvider(env),
      positiveInteger(env[timeoutName], 20_000, 120_000),
    );
    return Response.json(result, { headers: noStore });
  } catch (error) {
    const aiError = normalizeAIError(error);
    logFailure("AI operation failed", aiError);
    const status =
      aiError.code === "request_too_large"
        ? 413
        : aiError.code === "invalid_input"
          ? 400
          : aiError.code === "configuration_error"
            ? 503
            : aiError.code === "rate_limit"
              ? 429
              : aiError.code === "timeout" ||
                  aiError.code === "provider_unavailable" ||
                  aiError.code === "network_error"
                ? 502
                : 500;
    return Response.json(
      { error_code: aiError.code, error: aiError.toPublicJSON() },
      { status, headers: noStore },
    );
  }
}

function enforceRecordLimit(value: unknown, maxRecords: number) {
  if (!value || typeof value !== "object") return;
  const input = value as Record<string, unknown>;
  const count =
    Array.isArray(input["market_feed_records"]) && Array.isArray(input["news_records"])
      ? (input["market_feed_records"] as unknown[]).length +
        (input["news_records"] as unknown[]).length
      : input["snapshot"] &&
          typeof input["snapshot"] === "object" &&
          Array.isArray((input["snapshot"] as Record<string, unknown>)["stocks"])
        ? ((input["snapshot"] as Record<string, unknown>)["stocks"] as unknown[]).length
        : 0;
  if (count > maxRecords) throw new AIError("request_too_large");
}

async function readBoundedJSON(request: Request, maxBytes: number): Promise<unknown> {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json"))
    throw new AIError("invalid_input", "Content-Type must be application/json");
  const lengthHeader = request.headers.get("content-length");
  const length = lengthHeader === null ? 0 : Number(lengthHeader);
  if (!Number.isFinite(length) || length > maxBytes) throw new AIError("request_too_large");
  if (!request.body) throw new AIError("invalid_input", "Request body is required");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new AIError("request_too_large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new AIError("invalid_input", "Request body must be valid JSON");
  }
}

function positiveInteger(value: string | undefined, fallback: number, maximum: number): number {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback;
}

function safeProviderName(env: RuntimeEnvironment) {
  const value = (env["AI_PROVIDER"] ?? "gemini").toLowerCase();
  return /^[a-z0-9_-]{1,40}$/.test(value) ? value : "unknown";
}

function logFailure(context: string, error: AIError) {
  const secrets = [
    runtimeEnvironment()["GEMINI_API_KEY"],
    runtimeEnvironment()["INTERNAL_API_KEY"],
  ].filter((value): value is string => Boolean(value));
  let diagnostic = error.diagnostic ?? "";
  for (const secret of secrets) diagnostic = diagnostic.replaceAll(secret, "[redacted]");
  console.error(context, error.code, diagnostic.slice(0, 600));
}

export const aiHttpHandlers = createAIHttpHandlers();

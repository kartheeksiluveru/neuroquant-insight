# NeuroQuant AI infrastructure

NeuroQuant owns its Vite, TanStack Start, Nitro/Cloudflare build, model orchestration, and provider selection. AI workflows depend only on the `ModelProvider` contract in `src/ai/core/types.ts`; the Gemini adapter makes direct server-side requests to Google's official Interactions API. No Lovable AI gateway or third-party AI gateway is involved.

## Configuration

Copy `.env.example` into your local environment file and set `GEMINI_API_KEY` from Google AI Studio. Keep it in server-only environment secrets in the deployment platform; never use a `VITE_` prefix. Set `INTERNAL_API_KEY` to a strong random value for trusted server-to-server requests. All `/api/ai/*` routes, including health, require it in the `x-internal-key` header and fail closed when it is absent. `AI_PROVIDER` defaults to `gemini`; unsupported values fail with a configuration error. `GEMINI_MODEL` is required and has no code default: choose a model ID supported by your Google AI project and verify its current ID in Google's Gemini API documentation, because IDs may be retired or rerouted.

Request bounds default to `AI_MAX_REQUEST_BYTES=524288` (512 KiB) and `AI_MAX_RECORDS=200`. The per-workflow generation timeout defaults to 20 seconds and can be configured with `AI_INFLUENCE_REVIEW_TIMEOUT_MS` and `AI_MASTER_ANALYSIS_TIMEOUT_MS` (up to 120 seconds). Invalid or empty values use the documented defaults. Oversized bodies return HTTP 413; oversized record counts are rejected, never truncated.

For Vercel, add `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and `INTERNAL_API_KEY` to the project's server environment variables, plus any optional limits/timeouts, then redeploy. For Cloudflare, add secret bindings without putting values in `wrangler.toml` or source control:

```sh
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put INTERNAL_API_KEY
```

Configure non-secret `AI_PROVIDER`, `GEMINI_MODEL`, and optional `AI_MAX_REQUEST_BYTES`, `AI_MAX_RECORDS`, and timeout settings as Worker vars in the Cloudflare dashboard or Wrangler configuration. At runtime, `src/server.ts` copies the request's Worker `env` bindings to `globalThis.__env__`; `runtimeEnvironment()` merges those bindings over `process.env`, so Worker bindings take precedence while Node development can use loaded server variables. The Vite config loads `.env.local` into `process.env` only for the development server (`serve`, development mode), without a prefix filter; production builds do not load local env files. The provider registry reads `AI_PROVIDER`, `GEMINI_API_KEY`, and `GEMINI_MODEL` from that environment. Handler configuration and provider factories remain injectable for tests.

## Provider contract and extension

`ModelProvider` exposes `generate` (system instruction, user input, optional JSON Schema, limits, timeout) and `checkConnectivity`. Adapters normalize response text, model/provider identity, usage, and errors. The registry in `src/ai/core/registry.ts` chooses an adapter from `AI_PROVIDER`. To add GPT or Ollama, implement this interface and register a factory. Workflow code should not contain provider URLs, SDK types, or credentials.

## Workflows

### Influence Review

`runInfluenceReview(input, provider)` validates a cycle window and bounded feed/news records. It returns cycle status, entities, relationships, relationship direction, evidence type, source references, timestamps, uncertainty, and insufficient-evidence notes. Empty record sets return `empty_input` without model execution. Returned citations and relationship entity identifiers are checked against the supplied input. Relationships are not treated as causal proof.

### Master Analysis

`runMasterAnalysis(input, provider)` requires a snapshot and matching Influence Review. It rejects mismatched cycle IDs before model execution, validates the structured result, and checks stock/evidence references against supplied data. It organizes observations and missing information; it is not a prediction engine.

Neither workflow reads market feeds, writes to Supabase, schedules work, or persists data. They are independent and ready for a future Processing Unit integration, which is outside this change.

## HTTP operations

- `GET /api/ai/health` requires `x-internal-key`, performs a small real structured generation, caches its success or failure for 30 seconds, and reports provider, model, connectivity, elapsed time, and check time. It never returns credentials.
- `POST /api/ai/influence-review` accepts an `InfluenceReviewInputSchema` JSON object.
- `POST /api/ai/master-analysis` accepts a `MasterAnalysisInputSchema` JSON object.

POST operations require `x-internal-key` and accept JSON. Bodies default to 512 KiB and record counts default to 200, configurable as above. Responses disable caching. Errors use stable sanitized codes/messages; detailed diagnostics stay in server logs. There is no generic prompt execution endpoint. Workflow responses include metadata (`cycle_id`, provider, requested and actual model, prompt version, latency, and token usage when available); failures include a normalized `error_code`.

After configuring the deployment secrets and redeploying, verify connectivity from a trusted machine. Replace the URL with the deployment's origin and provide the key through your shell's secret manager/environment (do not paste it into logs or commit it):

```sh
curl --fail-with-body -sS 'https://YOUR_DEPLOYMENT_HOST/api/ai/health' \
  -H "x-internal-key: ${INTERNAL_API_KEY}"
```

The request returns HTTP 401 with a generic body when the header is missing/wrong or the server secret is not configured. A valid key triggers a provider check; a missing Gemini configuration returns a sanitized service-unavailable result. Health checks are cached for 30 seconds.

## Verification

Run `npm test`, `npx tsc --noEmit`, `npm run lint`, and `npm run build`. Adapter tests mock the Google endpoint and do not prove that a deployed key can authenticate. Use `GET /api/ai/health` after configuring a real key to verify live connectivity.

## Existing infrastructure and Lovable references

No AI gateway or model execution was present before this subsystem. The editor-only Lovable error reporting hook, `@lovable.dev/vite-tanstack-config` dependency, and unused-package allow-list entries were removed. Vite, TanStack Start, React, Tailwind, and Nitro/Cloudflare are now composed directly in the repository's build configuration; the Cloudflare Module preset and cron plugin are preserved. Existing Supabase preview-auth handling, migration settings, and cycle fallback remain in place because they support existing application behavior. Repository-controlled AI guidance now directs all model execution through the NeuroQuant-owned server provider abstraction.

The local environment's Supabase URL currently points to a Lovable Cloud-hosted Supabase endpoint. This task explicitly preserves the existing Supabase integration and forbids schema/data migration, so the current database backend is still an external dependency. Fully detaching that backend requires a separately authorized migration to an independently owned Supabase project. Generated Supabase integration files also contain legacy Lovable Cloud setup text and were left untouched under the generated-file rule. Legacy cron and migration environment variable names remain for compatibility; use `CRON_SECRET` for new deployment configuration.

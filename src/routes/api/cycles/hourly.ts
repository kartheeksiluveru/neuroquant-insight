import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";
import { env as cloudflareEnv } from "cloudflare:workers";

let scanInProgress = false;

function runtimeEnv(): Record<string, string | undefined> {
  const workerEnv = cloudflareEnv as unknown as Record<string, string | undefined>;
  const globalEnv = (globalThis as unknown as { __env__?: Record<string, string | undefined> }).__env__;
  return workerEnv ?? globalEnv ?? (process.env as Record<string, string | undefined>);
}

function matchesSecret(token: string, secret: string) {
  return timingSafeEqual(createHash("sha256").update(token).digest(), createHash("sha256").update(secret).digest());
}

export const Route = createFileRoute("/api/cycles/hourly")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const env = runtimeEnv();
        const token = /^Bearer ([^\s,]+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
        const secret = env["CYCLE_CRON_SECRET"] ?? env["CRON_SECRET"];
        if (!token || !secret || !matchesSecret(token, secret)) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (scanInProgress) return Response.json({ status: "already_running" }, { status: 409 });

        scanInProgress = true;
        try {
          const { runHourlyCycle } = await import("@/lib/hourly-cycle.server");
          const result = await runHourlyCycle(env["FINNHUB_API_KEY"], env["MARKETAUX_API_KEY"]);
          return Response.json(result, { status: result.status === "failed" ? 503 : 200, headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("[Hourly cycle] Run failed", error);
          return Response.json({ error: error instanceof Error ? error.message : "Hourly cycle failed" }, { status: 503 });
        } finally {
          scanInProgress = false;
        }
      },
    },
  },
});

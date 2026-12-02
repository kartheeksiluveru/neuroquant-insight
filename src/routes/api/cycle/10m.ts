import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";

let scanInProgress = false;

function matchesSecret(token: string, secret: string) {
  return timingSafeEqual(
    createHash("sha256").update(token).digest(),
    createHash("sha256").update(secret).digest(),
  );
}

export const Route = createFileRoute("/api/cycle/10m")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = /^Bearer ([^\s,]+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
        const configuredSecret = process.env["CRON_SECRET"] ?? process.env["LOVABLE_CRON_SECRET"];
        const manualSameOrigin =
          request.headers.get("x-nq-manual-run") === "true" &&
          request.headers.get("origin") === new URL(request.url).origin;
        if (
          !manualSameOrigin &&
          !(token && configuredSecret && matchesSecret(token, configuredSecret))
        ) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (scanInProgress) return Response.json({ status: "already_running" }, { status: 409 });
        scanInProgress = true;
        const startedAt = Date.now();
        try {
          const { runCycle10m } = await import("@/lib/market.server");
          const cycle = await runCycle10m(
            process.env["FINNHUB_API_KEY"],
            process.env["MARKETAUX_API_KEY"],
          );
          return Response.json({
            status: "complete",
            cycle_at: cycle.cycle_at,
            duration_ms: Date.now() - startedAt,
            stocks_scanned: cycle.stocks_scanned,
            coverage_complete: cycle.coverage_complete,
            plugins_online: cycle.plugins_online,
            plugins_total: cycle.plugins_total,
          });
        } catch {
          return Response.json({ error: "Cycle scan failed" }, { status: 503 });
        } finally {
          scanInProgress = false;
        }
      },
    },
  },
});

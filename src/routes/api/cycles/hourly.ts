import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";

let scanInProgress = false;

function matchesSecret(token: string, secret: string) {
  return timingSafeEqual(createHash("sha256").update(token).digest(), createHash("sha256").update(secret).digest());
}

export const Route = createFileRoute("/api/cycles/hourly")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = /^Bearer ([^\s,]+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
        const secret = process.env["CYCLE_CRON_SECRET"];
        if (!secret) {
          console.error("[Hourly cycle] CYCLE_CRON_SECRET is not configured on the server.");
          return Response.json({ error: "Hourly cycle authentication is unavailable" }, { status: 500, headers: { "Cache-Control": "no-store" } });
        }
        if (!token || !matchesSecret(token, secret)) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (scanInProgress) return Response.json({ status: "already_running" }, { status: 409 });

        scanInProgress = true;
        try {
          const { runHourlyCycle } = await import("@/lib/hourly-cycle.server");
          const result = await runHourlyCycle(process.env["FINNHUB_API_KEY"], process.env["MARKETAUX_API_KEY"]);
          return Response.json(result, { status: result.status === "failed" ? 503 : 200, headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("[Hourly cycle] Run failed; consult the persisted redacted error summary when available.");
          const cycleDate = new Date();
          cycleDate.setUTCMinutes(0, 0, 0);
          return Response.json({
            cycle_ts: cycleDate.toISOString(), status: "failed", prices_ok: 0,
            rows_written: { cycle_runs: 0, snapshots: 0, bucket_assignments: 0, snapshot_diffs: 0, catalyst_verdicts: 0 },
            error: "Hourly cycle failed; see server logs for the redacted error summary",
          }, { status: 503, headers: { "Cache-Control": "no-store" } });
        } finally {
          scanInProgress = false;
        }
      },
    },
  },
});

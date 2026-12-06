import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";

/** A "running" row older than this is treated as abandoned and reclaimed. */
const STALE_RUNNING_MS = 15 * 60_000;
const NO_STORE = { "Cache-Control": "no-store" } as const;

function matchesSecret(token: string, secret: string) {
  return timingSafeEqual(createHash("sha256").update(token).digest(), createHash("sha256").update(secret).digest());
}

function json(body: unknown, status: number, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

export function methodNotAllowed() {
  return json({ error: "Method not allowed" }, 405, { Allow: "POST" });
}

type CycleRunRow = { cycle_ts: string; completed_at: string | null };

/**
 * Claims the run slot using the persisted cycle_runs row instead of process memory, so overlapping
 * invocations on different serverless instances are still rejected.
 * Returns "already_running" while a live run is younger than STALE_RUNNING_MS; older runs are marked failed.
 */
export async function claimCycleSlot(
  db: { from: (table: string) => any },
  onReclaim: (cycleTs: string) => void,
): Promise<"claimed" | "already_running"> {
  const { data, error } = await db
    .from("cycle_runs")
    .select("cycle_ts, completed_at")
    .eq("status", "running");
  if (error) {
    throw new Error(`Could not inspect running cycles (${error.code ?? "unknown"}): ${error.message}`);
  }

  const now = Date.now();
  for (const row of (data ?? []) as CycleRunRow[]) {
    const startedAt = row.completed_at ? Date.parse(row.completed_at) : Number.NaN;
    const age = Number.isFinite(startedAt) ? now - startedAt : Number.POSITIVE_INFINITY;
    if (age < STALE_RUNNING_MS) return "already_running";

    const { error: reclaimError } = await db
      .from("cycle_runs")
      .update({
        status: "failed",
        error_summary: `Stale running cycle reclaimed after 15 minutes (started ${row.completed_at ?? "unknown"}).`,
        completed_at: new Date().toISOString(),
      })
      .eq("cycle_ts", row.cycle_ts);
    if (reclaimError) {
      throw new Error(`Could not reclaim stale cycle ${row.cycle_ts} (${reclaimError.code ?? "unknown"}): ${reclaimError.message}`);
    }
    onReclaim(row.cycle_ts);
  }
  return "claimed";
}

export const Route = createFileRoute("/api/cycles/hourly")({
  server: {
    handlers: {
      GET: async () => methodNotAllowed(),
      POST: async ({ request }) => {
        const token = /^Bearer ([^\s,]+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
        const secret = process.env["CYCLE_CRON_SECRET"];
        if (!secret) {
          console.error("[Hourly cycle] CYCLE_CRON_SECRET is not configured on the server.");
          return json({ error: "Hourly cycle authentication is unavailable" }, 500);
        }
        if (!token || !matchesSecret(token, secret)) {
          return json({ error: "Unauthorized" }, 401);
        }

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const db = supabaseAdmin as unknown as { from: (table: string) => any };
          const slot = await claimCycleSlot(db, cycleTs =>
            console.error(`[Hourly cycle] Reclaimed stale running row for ${cycleTs}.`),
          );
          if (slot === "already_running") return json({ status: "already_running" }, 409);
        } catch (error) {
          console.error("[Hourly cycle] Running-cycle check failed", error);
          return json({ error: "Hourly cycle lock check failed" }, 503);
        }

        try {
          const { runHourlyCycle } = await import("@/lib/hourly-cycle.server");
          const result = await runHourlyCycle(process.env["FINNHUB_API_KEY"], process.env["MARKETAUX_API_KEY"]);
          return json(result, result.status === "failed" ? 503 : 200);
        } catch (error) {
          console.error("[Hourly cycle] Run failed", error);
          const cycleDate = new Date();
          cycleDate.setUTCMinutes(0, 0, 0);
          return json(
            {
              cycle_ts: cycleDate.toISOString(),
              status: "failed",
              prices_ok: 0,
              rows_written: { cycle_runs: 0, snapshots: 0, bucket_assignments: 0, snapshot_diffs: 0, catalyst_verdicts: 0 },
              error: "Hourly cycle failed; see server logs for the redacted error summary",
            },
            503,
          );
        }
      },
    },
  },
});

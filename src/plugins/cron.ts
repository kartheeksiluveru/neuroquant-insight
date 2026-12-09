import { runHourlyCycle } from "../lib/hourly-cycle.server";

type NitroApp = { hooks: { hook: (n: string, f: (...a: unknown[]) => unknown) => void } };

function getEnv(): Record<string, string | undefined> {
  const g = globalThis as unknown as { __env__?: Record<string, string> };
  return g.__env__ ?? (process.env as Record<string, string | undefined>);
}

let cycleInFlight = false;

export default (nitroApp: NitroApp): void => {
  nitroApp.hooks.hook("cloudflare:scheduled", async () => {
    const startedAt = Date.now();
    const ts = new Date().toISOString();

    if (cycleInFlight) {
      console.log(JSON.stringify({ ts, event: "cycle_skipped_already_running", durationMs: Date.now() - startedAt }));
      return;
    }

    cycleInFlight = true;
    console.log(JSON.stringify({ ts, event: "cycle_started" }));

    try {
      const env = getEnv();
      const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "FINNHUB_API_KEY", "MARKETAUX_API_KEY"];
      const missing = required.filter(name => !env[name]?.trim());
      if (missing.length) {
        console.error(JSON.stringify({ ts, event: "cycle_failed", durationMs: Date.now() - startedAt, errorCategory: "missing_secret", missing }));
        return;
      }
      (globalThis as unknown as { __env__?: Record<string, string | undefined> }).__env__ = env;
      const result = await runHourlyCycle(env["FINNHUB_API_KEY"], env["MARKETAUX_API_KEY"]);
      const durationMs = Date.now() - startedAt;
      const rows = (result as any)?.rows_written ?? {};
      const status = (result as any)?.status;

      if (status === "failed") {
        console.error(JSON.stringify({ ts, event: "cycle_failed", status: "failed", durationMs, rowsWritten: rows }));
        return;
      }

      console.log(JSON.stringify({
        ts, event: "cycle_completed", status: status ?? "ok", durationMs,
        cycleTs: (result as any)?.cycle_ts ?? null, rowsWritten: rows,
      }));
    } catch (e) {
      console.error(JSON.stringify({
        ts, event: "cycle_failed", durationMs: Date.now() - startedAt,
        errorCategory: "exception",
        error: String(e instanceof Error ? e.message : e).slice(0, 200),
      }));
    } finally {
      cycleInFlight = false;
    }
  });
};

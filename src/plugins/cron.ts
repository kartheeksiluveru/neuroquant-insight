const CYCLE_ENDPOINT = "https://neuroquant-insight.karthiksiluveru94.workers.dev/api/cycles/hourly";

type NitroApp = { hooks: { hook: (n: string, f: (...a: unknown[]) => unknown) => void } };

function getEnv(): Record<string, string | undefined> {
  const g = globalThis as unknown as { __env__?: Record<string, string> };
  return g.__env__ ?? (process.env as Record<string, string | undefined>);
}

function safeSummary(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [redacted]")
    .replace(/\bsb_(secret|publishable)_[A-Za-z0-9_-]+/g, "[redacted]")
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, "[redacted]")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, 300);
}

let cycleInFlight = false;

export default (nitroApp: NitroApp): void => {
  nitroApp.hooks.hook("cloudflare:scheduled", async () => {
    const startedAt = Date.now();
    const ts = new Date().toISOString();
    const base = { ts, endpoint: "cycles/hourly" };

    if (cycleInFlight) {
      console.log(JSON.stringify({ ...base, event: "cycle_skipped_already_running", durationMs: Date.now() - startedAt }));
      return;
    }

    const secret = getEnv()["CYCLE_CRON_SECRET"];
    if (!secret) {
      console.error(JSON.stringify({ ...base, event: "cycle_failed", durationMs: Date.now() - startedAt, errorCategory: "missing_secret" }));
      return;
    }

    cycleInFlight = true;
    console.log(JSON.stringify({ ...base, event: "cycle_started" }));

    try {
      const res = await fetch(CYCLE_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secret}`,
          "Content-Type": "application/json",
          "User-Agent": "neuroquant-insight-cron/1.0",
        },
        body: JSON.stringify({ cron: "5 * * * *", scheduledTime: Date.now() }),
      });
      const bodyText = await res.text();
      const durationMs = Date.now() - startedAt;

      if (res.status === 200) {
        console.log(JSON.stringify({ ...base, event: "cycle_completed", status: 200, durationMs, summary: safeSummary(bodyText) }));
        return;
      }
      if (res.status === 409) {
        console.log(JSON.stringify({ ...base, event: "cycle_skipped_already_running", status: 409, durationMs, summary: safeSummary(bodyText) }));
        return;
      }
      console.error(JSON.stringify({ ...base, event: "cycle_failed", status: res.status, statusText: res.statusText, durationMs, errorCategory: "http_error", summary: safeSummary(bodyText) }));
    } catch (error) {
      console.error(JSON.stringify({ ...base, event: "cycle_failed", durationMs: Date.now() - startedAt, errorCategory: "network_error", error: safeSummary(error instanceof Error ? error.message : String(error)) }));
    } finally {
      cycleInFlight = false;
    }
  });
};

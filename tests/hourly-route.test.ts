import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { state, cycleSpy } = vi.hoisted(() => ({
  state: {
    rows: [] as Array<{ cycle_ts: string; completed_at: string | null }>,
    updates: [] as Array<{ cycle_ts: string; patch: Record<string, unknown> }>,
    selectError: null as null | { code: string; message: string },
  },
  cycleSpy: vi.fn(async () => ({
    cycle_ts: "2026-12-05T22:00:00.000Z",
    status: "complete" as const,
    prices_ok: 100,
  })),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({
      select: () => ({ eq: async () => ({ data: state.rows, error: state.selectError }) }),
      update: (patch: Record<string, unknown>) => ({
        eq: async (_column: string, cycleTs: string) => {
          state.updates.push({ cycle_ts: cycleTs, patch });
          return { error: null };
        },
      }),
    }),
  },
}));

vi.mock("@/lib/hourly-cycle.server", () => ({ runHourlyCycle: cycleSpy }));

import { Route } from "@/routes/api/cycles/hourly";

type Handler = (context: { request: Request }) => Promise<Response>;
const handlers = (Route as unknown as { options: { server: { handlers: { GET: Handler; POST: Handler } } } })
  .options.server.handlers;

const SECRET = "test-cycle-secret";
const URL_UNDER_TEST = "https://example.test/api/cycles/hourly";

function post(authorization?: string) {
  const headers: Record<string, string> = {};
  if (authorization) headers["authorization"] = authorization;
  return handlers.POST({ request: new Request(URL_UNDER_TEST, { method: "POST", headers }) });
}

describe("/api/cycles/hourly", () => {
  beforeEach(() => {
    process.env["CYCLE_CRON_SECRET"] = SECRET;
    state.rows = [];
    state.updates = [];
    state.selectError = null;
    cycleSpy.mockClear();
  });

  afterEach(() => {
    delete process.env["CYCLE_CRON_SECRET"];
  });

  it("returns 405 with Allow: POST for GET", async () => {
    const response = await handlers.GET({ request: new Request(URL_UNDER_TEST) });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });

  it("returns 401 without a bearer token", async () => {
    expect((await post()).status).toBe(401);
    expect(cycleSpy).not.toHaveBeenCalled();
  });

  it("returns 401 for a wrong bearer token", async () => {
    expect((await post("Bearer not-the-secret")).status).toBe(401);
    expect(cycleSpy).not.toHaveBeenCalled();
  });

  it("returns 500 when the server secret is not configured", async () => {
    delete process.env["CYCLE_CRON_SECRET"];
    expect((await post(`Bearer ${SECRET}`)).status).toBe(500);
  });

  it("returns 409 while a fresh cycle is running", async () => {
    const now = new Date().toISOString();
    state.rows = [{ cycle_ts: now, completed_at: now }];
    const response = await post(`Bearer ${SECRET}`);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ status: "already_running" });
    expect(state.updates).toHaveLength(0);
    expect(cycleSpy).not.toHaveBeenCalled();
  });

  it("marks a stale running row failed and runs the cycle", async () => {
    const stale = new Date(Date.now() - 20 * 60_000).toISOString();
    state.rows = [{ cycle_ts: stale, completed_at: stale }];
    const response = await post(`Bearer ${SECRET}`);
    expect(response.status).toBe(200);
    expect(state.updates).toHaveLength(1);
    expect(state.updates[0]?.cycle_ts).toBe(stale);
    expect(state.updates[0]?.patch["status"]).toBe("failed");
    expect(cycleSpy).toHaveBeenCalledTimes(1);
  });
});

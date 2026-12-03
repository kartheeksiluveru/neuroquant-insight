import type { LivePricesResponse, LiveQuote } from "../src/lib/market";
import type { NewsStream } from "../src/lib/news";
import { CHANNELS } from "../src/lib/news";
import { NEUROQUANT_100_UNIVERSE, TICKER_NAMES, type UniverseTicker } from "../src/lib/universe";

const url = process.env["SUPABASE_URL"] ?? process.env["NEUROQUANT_SUPABASE_SUPABASE_URL"];
const serviceRole = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? process.env["NEUROQUANT_SUPABASE_SUPABASE_SERVICE_ROLE_KEY"];
if (!url || !serviceRole) {
  console.error("Cycle verification requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or their NEUROQUANT_SUPABASE_* equivalents). No cycle was run.");
  process.exit(1);
}

const cycleTs = "2001-01-01T00:00:00.000Z";
const tables = ["cycle_runs", "snapshots", "bucket_assignments", "snapshot_diffs", "catalyst_verdicts"] as const;
type Counts = Record<(typeof tables)[number], number>;

async function main() {
  const { supabaseAdmin } = await import("../src/integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as { from: (table: string) => any };
  const readCounts = async (): Promise<Counts> => {
    const entries = await Promise.all(tables.map(async table => {
      const { count, error } = await db.from(table).select("cycle_ts", { count: "exact", head: true }).eq("cycle_ts", cycleTs);
      if (error) throw new Error(`${table} count failed (${error.code ?? "unknown"}): ${error.message}`);
      return [table, count ?? 0] as const;
    }));
    return Object.fromEntries(entries) as Counts;
  };

  const tickers: UniverseTicker[] = ["AAPL", "MSFT", "NVDA"];
  if (tickers.some(ticker => !(NEUROQUANT_100_UNIVERSE as readonly string[]).includes(ticker))) throw new Error("Mock ticker is outside the configured universe.");
  const asOfUtc = new Date().toISOString();
  const quotes: LiveQuote[] = tickers.map(ticker => ({
    ticker, name: TICKER_NAMES[ticker], price: 102, prev_close: 100, change_pct: 2,
    bid: 101.99, ask: 102.01, spark: [100, 99.5, 100.8, 99.7, 102], volume: 250_000,
    source: "simulated", updated_at: asOfUtc, asOfUtc,
  }));
  const prices: LivePricesResponse = {
    quotes, source: "simulated", market_open: false, market_status: "CLOSED",
    updated_at: asOfUtc, active_alerts: 3, dataMode: "SIMULATED_SANDBOX",
  };
  const news: NewsStream = {
    items: [], headline_coverage: [],
    health: CHANNELS.map((channel, index) => ({ channel: channel.id, status: index === 0 ? "ONLINE" : "DEGRADED", count: 0, detail: "Verification mock" })),
    velocity: {}, generated_at: asOfUtc, last_successful_fetch_utc: asOfUtc,
    healthy_sources_count: 1, total_sources_count: CHANNELS.length, volatility: null, universe_provisional: false,
  };
  const options = { cycleTs, collectPrices: async () => prices, collectNews: async () => news };
  const before = await readCounts();
  const first = await (await import("../src/lib/hourly-cycle.server")).runHourlyCycle(undefined, undefined, options);
  const afterFirst = await readCounts();
  const second = await (await import("../src/lib/hourly-cycle.server")).runHourlyCycle(undefined, undefined, options);
  const afterSecond = await readCounts();
  console.log(JSON.stringify({ cycle_ts: cycleTs, mock_tickers: tickers, before, first_run: first, after_first: afterFirst, second_run: second, after_second: afterSecond }, null, 2));
}

main().catch(error => {
  const message = error instanceof Error ? error.message : "Unknown verification failure";
  console.error(`Cycle verification failed: ${message.replace(/[\r\n]+/g, " ").slice(0, 500)}`);
  process.exitCode = 1;
});

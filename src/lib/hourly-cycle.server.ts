import { NEUROQUANT_100_UNIVERSE, type UniverseTicker } from "./universe";
import { computeStockMetric, getMarketSession, type LiveQuote, type StockCycleMetric } from "./market";
import { getLivePrices } from "./market.server";
import { getNewsStream } from "./news-plugins.server";
import { validateQuote } from "./quote-validator";

type DbRow = Record<string, unknown>;
type CycleStatus = "complete" | "partial" | "failed";
type DiffStatus = "ok" | "gap_or_open" | "halted" | "missing_prior";
type MetricRow = { ticker: UniverseTicker; price: number; ve: number; ifs: number; bucket: number; previousBucket: number | null; payload: StockCycleMetric; asOf: string; volume: number | null };

const WRITE_BATCH_SIZE = 50;
const TABLES = ["snapshots", "bucket_assignments", "snapshot_diffs", "catalyst_verdicts"] as const;

function hourFloor(date = new Date()) {
  const value = new Date(date);
  value.setUTCMinutes(0, 0, 0);
  return value;
}

function dbMode(mode: string | undefined): "live" | "delayed" | "last_close" | "simulated_sandbox" {
  if (mode === "LIVE") return "live";
  if (mode === "DELAYED") return "delayed";
  if (mode === "LAST_CLOSE") return "last_close";
  return "simulated_sandbox";
}

function bucketNumber(metric: StockCycleMetric) {
  return metric.bucket === "UNUSUAL" ? 1 : metric.bucket === "MODERATE" ? 2 : 3;
}

function chunks<T>(rows: T[], size = WRITE_BATCH_SIZE): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < rows.length; i += size) result.push(rows.slice(i, i + size));
  return result;
}

async function saveBatches(db: { from: (table: string) => any }, table: typeof TABLES[number], rows: DbRow[], conflict: string, onWritten: (count: number) => void) {
  let written = 0;
  for (const batch of chunks(rows)) {
    if (!batch.length) continue;
    const { error } = await db.from(table).upsert(batch, { onConflict: conflict });
    if (error) throw new Error(`${table} upsert failed (${error.code ?? "unknown"}): ${error.message ?? "database rejected the batch"}`);
    written += batch.length;
    onWritten(written);
  }
}

function marketDate(value: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}

function safeJson(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function errorText(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const secrets = [process.env["CYCLE_CRON_SECRET"], process.env["CRON_SECRET"], process.env["SUPABASE_SERVICE_ROLE_KEY"], process.env["NEUROQUANT_SUPABASE_SUPABASE_SERVICE_ROLE_KEY"], process.env["FINNHUB_API_KEY"], process.env["MARKETAUX_API_KEY"]].filter((value): value is string => Boolean(value));
  return secrets.reduce((text, secret) => text.split(secret).join("[redacted]"), message)
    .replace(/[\r\n]+/g, " ").slice(0, 500);
}

export interface HourlyCycleResult {
  cycle_ts: string;
  status: CycleStatus;
  prices_ok: number;
  news_sources_ok: number;
  buckets: { bucket1: number; bucket2: number; bucket3: number };
  diffs_written: number;
  rows_written: { cycle_runs: number; snapshots: number; bucket_assignments: number; snapshot_diffs: number; catalyst_verdicts: number };
  duration_ms: number;
  error_summary: string | null;
}

/** Runs one UTC-hour idempotent scan and persists only validated, explicitly-modeled data. */
export interface HourlyCycleOptions {
  cycleTs?: string;
  collectPrices?: () => Promise<Awaited<ReturnType<typeof getLivePrices>>>;
  collectNews?: () => Promise<Awaited<ReturnType<typeof getNewsStream>>>;
}

export async function runHourlyCycle(finnhubKey?: string, marketauxKey?: string, options: HourlyCycleOptions = {}): Promise<HourlyCycleResult> {
  const started = Date.now();
  const cycleDate = hourFloor(options.cycleTs ? new Date(options.cycleTs) : new Date());
  const cycleTs = cycleDate.toISOString();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as { from: (table: string) => any };
  const errors: string[] = [];
  let pricesOk = 0;
  let newsSourcesOk = 0;
  let asOfUtc: string | null = null;
  let dataMode: ReturnType<typeof dbMode> = "simulated_sandbox";
  let writtenSnapshots = 0;
  let diffsWritten = 0;
  const rowsWritten = { cycle_runs: 0, snapshots: 0, bucket_assignments: 0, snapshot_diffs: 0, catalyst_verdicts: 0 };
  const bucketCounts = { bucket1: 0, bucket2: 0, bucket3: 0 };

  const initialRun = await db.from("cycle_runs").upsert({
    cycle_ts: cycleTs,
    status: "running",
    data_mode: dataMode,
    prices_ok: 0,
    news_sources_ok: 0,
    ai_calls_made: 0,
    error_summary: null,
    completed_at: new Date().toISOString(),
  }, { onConflict: "cycle_ts" });
  if (initialRun.error) {
    const summary = errorText(`Could not start hourly cycle (${initialRun.error.code ?? "unknown"}): ${initialRun.error.message}`);
    const failed = await db.from("cycle_runs").upsert({
      cycle_ts: cycleTs, status: "failed", data_mode: dataMode, prices_ok: 0, news_sources_ok: 0,
      ai_calls_made: 0, error_summary: summary, completed_at: new Date().toISOString(),
    }, { onConflict: "cycle_ts" });
    if (failed.error) console.error("[Supabase] Could not record failed hourly cycle", errorText(failed.error.message));
    return {
      cycle_ts: cycleTs, status: "failed", prices_ok: 0, news_sources_ok: 0,
      buckets: bucketCounts, diffs_written: 0,
      rows_written: { cycle_runs: failed.error ? 0 : 1, snapshots: 0, bucket_assignments: 0, snapshot_diffs: 0, catalyst_verdicts: 0 },
      duration_ms: Date.now() - started, error_summary: summary,
    };
  }
  rowsWritten.cycle_runs = 1;

  try {
    const [priceResult, newsResult] = await Promise.allSettled([
      (options.collectPrices ?? getLivePrices)(),
      (options.collectNews ?? (() => getNewsStream(finnhubKey, marketauxKey)))(),
    ]);
    const prices = priceResult.status === "fulfilled" ? priceResult.value : null;
    const news = newsResult.status === "fulfilled" ? newsResult.value : null;
    if (priceResult.status === "rejected") errors.push(`Prices: ${errorText(priceResult.reason)}`);
    if (newsResult.status === "rejected") errors.push(`News: ${errorText(newsResult.reason)}`);
    if (prices) {
      dataMode = dbMode(prices.dataMode);
      asOfUtc = prices.updated_at;
    }
    newsSourcesOk = news?.health.filter(source => source.status === "ONLINE").length ?? 0;

    const historySince = new Date(cycleDate.getTime() - 3 * 60 * 60_000 - 15 * 60_000).toISOString();
    const { data: historyRows, error: historyError } = await db
      .from("snapshots")
      .select("ticker, cycle_ts, as_of_utc, price, volume, ve, ifs, payload")
      .in("ticker", [...NEUROQUANT_100_UNIVERSE])
      .gte("cycle_ts", historySince)
      .lt("cycle_ts", cycleTs)
      .order("cycle_ts", { ascending: false });
    if (historyError) throw new Error(`Could not read prior hourly snapshots (${historyError.code ?? "unknown"}): ${historyError.message}`);

    const history = (historyRows ?? []) as DbRow[];
    const previousByTicker = new Map<string, DbRow[]>();
    for (const row of history) {
      const ticker = String(row["ticker"] ?? "");
      const list = previousByTicker.get(ticker) ?? [];
      list.push(row);
      previousByTicker.set(ticker, list);
    }

    const validQuotes: Array<{ quote: LiveQuote; previous: DbRow | undefined }> = [];
    for (const quote of prices?.quotes ?? []) {
      try {
        if (!(NEUROQUANT_100_UNIVERSE as readonly string[]).includes(quote.ticker)) continue;
        const oldRows = previousByTicker.get(quote.ticker) ?? [];
        const previous = oldRows[0];
        const previousPrice = previous ? Number(previous["price"]) : undefined;
        const asOf = quote.asOfUtc ?? quote.updated_at;
        const checked = validateQuote({ price: quote.price, prev_close: quote.prev_close, asOfUtc: asOf }, previousPrice);
        if (!checked.ok) {
          errors.push(`${quote.ticker} quarantined: ${checked.reason}`);
          continue;
        }
        validQuotes.push({ quote, previous });
      } catch (error) {
        errors.push(`${quote.ticker} quote skipped: ${errorText(error)}`);
      }
    }
    pricesOk = validQuotes.length;

    const feedHealthy = newsSourcesOk > 0;
    const coverageComplete = pricesOk === NEUROQUANT_100_UNIVERSE.length && feedHealthy;
    const metrics: MetricRow[] = [];
    for (const { quote, previous } of validQuotes) {
      try {
        const oldPayload = safeJson(previous?.["payload"]);
        const priorMetric = oldPayload["metric"] as StockCycleMetric | undefined;
        const metric = computeStockMetric(quote, news?.items ?? [], priorMetric, Date.now(), coverageComplete, feedHealthy);
        const bucket = bucketNumber(metric);
        bucketCounts[`bucket${bucket}` as keyof typeof bucketCounts] += 1;
        metrics.push({
          ticker: quote.ticker,
          price: quote.price,
          ve: metric.v_e,
          ifs: metric.ifs,
          bucket,
          previousBucket: priorMetric ? bucketNumber(priorMetric) : null,
          payload: metric,
          asOf: quote.asOfUtc ?? quote.updated_at,
          volume: Number.isFinite(quote.volume) ? Math.max(0, Math.trunc(quote.volume!)) : null,
        });
      } catch (error) {
        errors.push(`${quote.ticker} metric skipped: ${errorText(error)}`);
      }
    }

    const snapshotRows: DbRow[] = metrics.map(row => ({
      ticker: row.ticker,
      cycle_ts: cycleTs,
      as_of_utc: row.asOf,
      data_mode: dataMode,
      price: row.price,
      volume: row.volume,
      ve: row.ve,
      ifs: row.ifs,
      payload: { metric: row.payload, quote_source: dataMode },
    }));
    const bucketRows: DbRow[] = metrics.map(row => ({ ticker: row.ticker, cycle_ts: cycleTs, bucket: row.bucket }));

    const diffRows: DbRow[] = [];
    for (const current of metrics) {
      for (const lookback of [1, 2, 3] as const) {
        try {
          const targetMs = cycleDate.getTime() - lookback * 60 * 60_000;
          const prior = (previousByTicker.get(current.ticker) ?? []).find(row =>
            Math.abs(Date.parse(String(row["cycle_ts"])) - targetMs) <= 15 * 60_000,
          );
          let diffStatus: DiffStatus;
          if (prices?.market_open && current.volume === 0) diffStatus = "halted";
          else if (prior && (!getMarketSession(new Date(cycleTs)).market_open ||
            !getMarketSession(new Date(String(prior["cycle_ts"]))).market_open ||
            marketDate(String(prior["cycle_ts"])) !== marketDate(cycleTs))) diffStatus = "gap_or_open";
          else if (!prior) {
            const latestPrior = (previousByTicker.get(current.ticker) ?? [])[0];
            const crossesSessionGap = !getMarketSession(new Date(cycleTs)).market_open ||
              (latestPrior && marketDate(String(latestPrior["cycle_ts"])) !== marketDate(cycleTs));
            diffStatus = crossesSessionGap ? "gap_or_open" : "missing_prior";
          } else {
            diffStatus = "ok";
          }
          const priorPayload = safeJson(prior?.["payload"]);
          const priorMetric = priorPayload["metric"] as StockCycleMetric | undefined;
          const priorBucket = priorMetric ? bucketNumber(priorMetric) : null;
          diffRows.push({
            ticker: current.ticker,
            cycle_ts: cycleTs,
            lookback_hours: lookback,
            diff_status: diffStatus,
            price_delta_pct: diffStatus === "ok" && prior ? ((current.price / Number(prior["price"]) - 1) * 100) : null,
            ve_delta: diffStatus === "ok" && prior ? current.ve - Number(prior["ve"]) : null,
            ifs_delta: diffStatus === "ok" && prior ? current.ifs - Number(prior["ifs"]) : null,
            from_bucket: diffStatus === "ok" ? priorBucket : null,
            to_bucket: diffStatus === "ok" ? current.bucket : null,
          });
        } catch (error) {
          errors.push(`${current.ticker} ${lookback}h diff skipped: ${errorText(error)}`);
        }
      }
    }

    const catalystRows: DbRow[] = [];
    for (const current of metrics) {
      const priorBucket = current.previousBucket;
      const isBucket1 = current.bucket === 1;
      const isMigration = isBucket1 && priorBucket !== null && priorBucket > 1;
      if (!isBucket1 && !isMigration) continue;
      const headlines = current.payload.latest_headlines;
      const catalystType = !feedHealthy
        ? "feed_unavailable"
        : current.payload.causal_status === "POLICY_DRIVEN"
          ? "policy_filing"
          : headlines.length > 0 ? "news" : "zero_news";
      const verdict = catalystType === "feed_unavailable"
        ? "Public feed coverage is unavailable; no zero-catalyst conclusion is made."
        : catalystType === "zero_news"
          ? "No linked public catalyst was found in the available feed window."
          : `${headlines.length} linked public catalyst${headlines.length === 1 ? "" : "s"} found in the latest feed window.`;
      const base = {
        ticker: current.ticker,
        cycle_ts: cycleTs,
        catalyst_type: catalystType,
        headline_count: headlines.length,
        verdict,
        sources: headlines.map(item => ({ title: item.title, publisher: item.publisher, canonical_url: item.canonical_url, published_at_utc: item.published_at_utc })),
        model_used: "deterministic-v1",
      };
      if (isBucket1) catalystRows.push({ ...base, trigger_type: "bucket1" });
      if (isMigration) catalystRows.push({ ...base, trigger_type: "migration" });
    }

    for (const [table, rows, conflict] of [
      ["snapshots", snapshotRows, "ticker,cycle_ts"],
      ["bucket_assignments", bucketRows, "ticker,cycle_ts"],
      ["snapshot_diffs", diffRows, "ticker,cycle_ts,lookback_hours"],
      ["catalyst_verdicts", catalystRows, "ticker,cycle_ts,trigger_type"],
    ] as const) {
      await saveBatches(db, table, rows, conflict, count => { rowsWritten[table] = count; });
        if (table === "snapshots") writtenSnapshots = rowsWritten.snapshots;
        if (table === "snapshot_diffs") diffsWritten = rowsWritten.snapshot_diffs;
    }

    const status: CycleStatus = errors.length === 0 && pricesOk === 100 && feedHealthy
      ? "complete"
      : writtenSnapshots === 0 && pricesOk === 0 ? "failed" : "partial";
    const result: HourlyCycleResult = {
      cycle_ts: cycleTs,
      status,
      prices_ok: pricesOk,
      news_sources_ok: newsSourcesOk,
      buckets: bucketCounts,
      diffs_written: diffsWritten,
      duration_ms: Date.now() - started,
      error_summary: errors.length ? errors.join("; ").slice(0, 500) : null,
      rows_written: rowsWritten,
    };
    const { error: finishError } = await db.from("cycle_runs").upsert({
      cycle_ts: cycleTs,
      status,
      data_mode: dataMode,
      prices_ok: pricesOk,
      news_sources_ok: newsSourcesOk,
      ai_calls_made: 0,
      as_of_utc: asOfUtc,
      error_summary: result.error_summary,
      completed_at: new Date().toISOString(),
    }, { onConflict: "cycle_ts" });
    if (finishError) throw new Error(`Cycle finished but status row could not be saved (${finishError.code ?? "unknown"}): ${finishError.message}`);
    return result;
  } catch (error) {
    errors.push(errorText(error));
    const status: CycleStatus = "failed";
    const { error: finishError } = await db.from("cycle_runs").upsert({
      cycle_ts: cycleTs,
      status,
      data_mode: dataMode,
      prices_ok: pricesOk,
      news_sources_ok: newsSourcesOk,
      ai_calls_made: 0,
      as_of_utc: asOfUtc ?? new Date().toISOString(),
      error_summary: errors.map(errorText).join("; ").slice(0, 500),
      completed_at: new Date().toISOString(),
    }, { onConflict: "cycle_ts" });
    if (finishError) {
      console.error("[Supabase] Could not record failed hourly cycle", errorText(finishError.message));
      throw error;
    }
    return {
      cycle_ts: cycleTs, status, prices_ok: pricesOk, news_sources_ok: newsSourcesOk,
      buckets: bucketCounts, diffs_written: diffsWritten, rows_written: rowsWritten,
      duration_ms: Date.now() - started, error_summary: errors.map(errorText).join("; ").slice(0, 500),
    };
  }
}

export async function readLatestHourlyCycle() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as { from: (table: string) => any };
  const { data: runs, error: runError } = await db.from("cycle_runs").select("*").order("cycle_ts", { ascending: false }).limit(1);
  if (runError) throw new Error(`Could not read latest hourly cycle: ${runError.message}`);
  const run = (runs ?? [])[0] as DbRow | undefined;
  if (!run) return { cycle: null, snapshots: [], buckets: [], diffs: [], catalysts: [] };
  const cycleTs = String(run["cycle_ts"]);
  const queries = await Promise.all([
    db.from("snapshots").select("ticker, cycle_ts, as_of_utc, data_mode, price, volume, ve, ifs, payload").eq("cycle_ts", cycleTs).order("ticker"),
    db.from("bucket_assignments").select("ticker, cycle_ts, bucket").eq("cycle_ts", cycleTs).order("bucket").order("ticker"),
    db.from("snapshot_diffs").select("ticker, cycle_ts, lookback_hours, diff_status, price_delta_pct, ve_delta, ifs_delta, from_bucket, to_bucket").eq("cycle_ts", cycleTs).order("lookback_hours"),
    db.from("catalyst_verdicts").select("ticker, cycle_ts, trigger_type, catalyst_type, headline_count, verdict, sources, model_used").eq("cycle_ts", cycleTs).order("ticker"),
  ]);
  const labels = ["snapshots", "bucket assignments", "snapshot diffs", "catalyst verdicts"];
  for (let i = 0; i < queries.length; i++) if (queries[i].error) throw new Error(`Could not read ${labels[i]}: ${queries[i].error.message}`);
  return {
    cycle: run,
    snapshots: queries[0].data ?? [],
    buckets: queries[1].data ?? [],
    diffs: queries[2].data ?? [],
    catalysts: queries[3].data ?? [],
  };
}

import { NEUROQUANT_100_UNIVERSE, TICKER_NAMES, fromYahooSymbol, yahooSymbol, type UniverseTicker } from "./universe";
import { computeStockMetric, getMarketSession, type CycleSnapshot, type LivePricesResponse, type LiveQuote, type PriceSource, type StockCycleMetric } from "./market";
import { getNewsStream } from "./news-plugins.server";
import { validateQuote } from "./quote-validator";

const CHUNK_SIZE = 20;
const PRICE_TTL_MS = 5_000;
const CYCLE_TTL_MS = 600_000;

let priceCache: { until: number; data: LivePricesResponse } | undefined;
let pricePending: Promise<LivePricesResponse> | undefined;
let cycleCache: { until: number; data: CycleSnapshot } | undefined;
const lastAcceptedPrice = new Map<UniverseTicker, number>();

function fallbackQuote(ticker: UniverseTicker, nowIso: string): LiveQuote {
  let hash = 2166136261;
  for (const ch of ticker) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  const base = 45 + ((hash >>> 0) % 420);
  const wave = Math.sin(Date.now() / 45_000 + (hash % 31)) * 0.6;
  const price = Math.round((base + wave) * 100) / 100;
  const prev_close = Math.round(base * 100) / 100;
  const change_pct = Math.round(((price - prev_close) / prev_close) * 10000) / 100;
  const spread = Math.max(0.01, Math.round(price * 0.0004 * 100) / 100);
  const spark = Array.from({ length: 12 }, (_, idx) =>
    Math.round((prev_close + ((price - prev_close) * (idx + 1)) / 12 + Math.sin(idx + (hash % 7)) * 0.25) * 100) / 100,
  );
  return {
    ticker,
    name: TICKER_NAMES[ticker],
    price,
    prev_close,
    change_pct,
    bid: Math.round((price - spread) * 100) / 100,
    ask: Math.round((price + spread) * 100) / 100,
    spark,
    source: "simulated",
    updated_at: nowIso,
    asOfUtc: nowIso,
  };
}

async function fetchYahooChunk(tickers: UniverseTicker[], nowIso: string): Promise<Map<UniverseTicker, LiveQuote>> {
  const symbols = tickers.map(yahooSymbol).join(",");
  const url = `https://query1.finance.yahoo.com/v8/finance/spark?symbols=${encodeURIComponent(symbols)}&range=1d&interval=5m`;
  let res: Response | undefined;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(url, {
        signal: AbortSignal.timeout(4500),
        headers: { "User-Agent": "Mozilla/5.0 (compatible; NeuroQuant/1.0)", Accept: "application/json" },
      });
      if (res.ok) break;
      lastError = new Error(`Yahoo spark ${res.status}`);
    } catch (error) {
      lastError = error;
    }
    if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 200));
  }
  if (!res?.ok) throw lastError instanceof Error ? lastError : new Error("Yahoo spark request failed");
  const json = (await res.json()) as Record<string, { close?: (number | null)[]; volume?: (number | null)[]; timestamp?: number[]; chartPreviousClose?: number; symbol?: string }>;
  const out = new Map<UniverseTicker, LiveQuote>();
  for (const [sym, entry] of Object.entries(json)) {
    if (!entry || !Array.isArray(entry.close)) continue;
    const ticker = fromYahooSymbol(sym) as UniverseTicker;
    if (!TICKER_NAMES[ticker]) continue;
    const closes = entry.close.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    if (!closes.length) continue;
    const price = Math.round((closes[closes.length - 1] ?? 0) * 100) / 100;
    const prev_close = Math.round((entry.chartPreviousClose ?? closes[0] ?? price) * 100) / 100;
    const timestamp = entry.timestamp?.at(-1);
    const asOfUtc = typeof timestamp === "number" ? new Date(timestamp * 1000).toISOString() : "";
    if (!validateQuote({ price, prev_close, asOfUtc }, lastAcceptedPrice.get(ticker)).ok) continue;
    const change_pct = prev_close > 0 ? Math.round(((price - prev_close) / prev_close) * 10000) / 100 : 0;
    const spread = Math.max(0.01, Math.round(price * 0.0003 * 100) / 100);
    out.set(ticker, {
      ticker,
      name: TICKER_NAMES[ticker],
      price,
      prev_close,
      change_pct,
      bid: Math.round((price - spread) * 100) / 100,
      ask: Math.round((price + spread) * 100) / 100,
      spark: closes.slice(-24).map(v => Math.round(v * 100) / 100),
      volume: entry.volume?.at(-1) ?? null,
      source: "yahoo",
      updated_at: nowIso,
      asOfUtc,
    });
    lastAcceptedPrice.set(ticker, price);
  }
  return out;
}

export async function getLivePrices(): Promise<LivePricesResponse> {
  if (priceCache && priceCache.until > Date.now()) return priceCache.data;
  if (!pricePending) {
    pricePending = (async () => {
      const nowIso = new Date().toISOString();
      const chunks: UniverseTicker[][] = [];
      for (let i = 0; i < NEUROQUANT_100_UNIVERSE.length; i += CHUNK_SIZE) {
        chunks.push([...NEUROQUANT_100_UNIVERSE.slice(i, i + CHUNK_SIZE)]);
      }
      // 5 chunks of 20 fits inside the 6-outbound-connection Cloudflare Workers limit
      const settled = await Promise.allSettled(chunks.map(chunk => fetchYahooChunk(chunk, nowIso)));
      const merged = new Map<UniverseTicker, LiveQuote>();
      for (const r of settled) {
        if (r.status === "fulfilled") {
          for (const [k, v] of r.value) merged.set(k, v);
        }
      }
      let yahooCount = 0;
      const quotes: LiveQuote[] = NEUROQUANT_100_UNIVERSE.map(ticker => {
        const found = merged.get(ticker);
        if (found) { yahooCount++; return found; }
        return fallbackQuote(ticker, nowIso);
      });
      const source: PriceSource = yahooCount === quotes.length ? "yahoo" : yahooCount > 0 ? "mixed" : "simulated";
      const session = getMarketSession();
      const active_alerts = quotes.filter(q => Math.abs(q.change_pct) >= 2.5).length;
      const data: LivePricesResponse = {
        quotes,
        source,
        market_open: session.market_open,
        market_status: session.market_status,
        updated_at: nowIso,
        active_alerts,
        dataMode: source === "simulated" ? "SIMULATED_SANDBOX" : source !== "yahoo" ? "DELAYED" : !session.market_open ? "LAST_CLOSE" :
          quotes.every(q => Date.now() - Date.parse(q.asOfUtc ?? q.updated_at) <= 60_000) ? "LIVE" : "DELAYED",
      };
      priceCache = { until: Date.now() + PRICE_TTL_MS, data };
      return data;
    })().finally(() => { pricePending = undefined; });
  }
  return pricePending;
}

export async function runCycle10m(finnhubKey?: string, marketauxKey?: string): Promise<CycleSnapshot> {
  const [prices, news] = await Promise.all([
    getLivePrices(),
    getNewsStream(finnhubKey, marketauxKey),
  ]);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: prevRows } = await supabaseAdmin
    .from("stock_cycle_snapshots")
    .select("cycle_at, payload")
    .order("cycle_at", { ascending: false })
    .limit(1);

  const prevRow = prevRows?.[0];
  const prevMap = new Map<string, StockCycleMetric>();
  const prevPayload = prevRow?.payload as unknown as { stocks?: StockCycleMetric[] } | null;
  if (Array.isArray(prevPayload?.stocks)) {
    for (const s of prevPayload.stocks) prevMap.set(s.ticker, s);
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const nextIso = new Date(nowMs + CYCLE_TTL_MS).toISOString();
  const pluginsOnline = news.health.filter(h => h.status === "ONLINE").length;
  const pluginsTotal = news.health.length;
  const coverageComplete = pluginsTotal > 0 && pluginsOnline === pluginsTotal;

  const stocks = prices.quotes.map(quote =>
    computeStockMetric(quote, news.items, prevMap.get(quote.ticker), nowMs, coverageComplete),
  );

  const snapshot: CycleSnapshot = {
    cycle_at: nowIso,
    previous_cycle_at: prevRow?.cycle_at ?? null,
    next_cycle_at: nextIso,
    price_source: prices.source,
    coverage_complete: coverageComplete,
    plugins_online: pluginsOnline,
    plugins_total: pluginsTotal,
    stocks_scanned: stocks.length,
    stocks,
  };

  const { error: insertError } = await supabaseAdmin.from("stock_cycle_snapshots").insert({
    cycle_at: nowIso,
    price_source: prices.source,
    coverage_complete: coverageComplete,
    plugins_online: pluginsOnline,
    plugins_total: pluginsTotal,
    stocks_scanned: stocks.length,
    payload: { stocks } as unknown as Record<string, never>,
  });
  if (insertError) {
    console.error("[Supabase] Failed to persist stock cycle snapshot", {
      code: insertError.code,
      message: insertError.message,
      hint: insertError.hint,
    });
    throw new Error(`Supabase snapshot write failed (${insertError.code || "unknown"})`);
  }

  cycleCache = { until: nowMs + CYCLE_TTL_MS, data: snapshot };
  return snapshot;
}

export async function getLatestCycle10m(finnhubKey?: string, marketauxKey?: string, force = false): Promise<CycleSnapshot> {
  if (!force && cycleCache && cycleCache.until > Date.now()) return cycleCache.data;
  if (!force) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: rows } = await supabaseAdmin
        .from("stock_cycle_snapshots")
        .select("cycle_at, price_source, coverage_complete, plugins_online, plugins_total, stocks_scanned, payload")
        .order("cycle_at", { ascending: false })
        .limit(2);
      const latest = rows?.[0];
      if (latest) {
        const age = Date.now() - Date.parse(latest.cycle_at);
        const payload = latest.payload as unknown as { stocks?: StockCycleMetric[] } | null;
        if (age < CYCLE_TTL_MS && Array.isArray(payload?.stocks) && payload.stocks.length === NEUROQUANT_100_UNIVERSE.length) {
          const snap: CycleSnapshot = {
            cycle_at: latest.cycle_at,
            previous_cycle_at: rows?.[1]?.cycle_at ?? null,
            next_cycle_at: new Date(Date.parse(latest.cycle_at) + CYCLE_TTL_MS).toISOString(),
            price_source: (latest.price_source as PriceSource) ?? "yahoo",
            coverage_complete: latest.coverage_complete,
            plugins_online: latest.plugins_online,
            plugins_total: latest.plugins_total,
            stocks_scanned: latest.stocks_scanned,
            stocks: payload.stocks,
          };
          cycleCache = { until: Date.parse(latest.cycle_at) + CYCLE_TTL_MS, data: snap };
          return snap;
        }
      }
    } catch {
      // Fall through to compute a fresh cycle if DB read fails
    }
  }
  return runCycle10m(finnhubKey, marketauxKey);
}

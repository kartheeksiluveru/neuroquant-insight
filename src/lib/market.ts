import type { ChannelId, NewsItem } from "./news";
import { TICKER_NAMES, type UniverseTicker } from "./universe";
import { classifyTelemetryBucket, type TelemetryBucket } from "./telemetry-config";

export type PriceSource = "yahoo" | "mixed" | "simulated";
export type DataMode = "LIVE" | "DELAYED" | "LAST_CLOSE" | "SIMULATED_SANDBOX";
export type MarketStatus = "OPEN" | "PRE-MARKET" | "AFTER-HOURS" | "CLOSED";

export interface LiveQuote {
  ticker: UniverseTicker;
  name: string;
  price: number;
  prev_close: number;
  change_pct: number;
  bid: number;
  ask: number;
  spark: number[];
  volume?: number | null;
  source: "yahoo" | "simulated";
  updated_at: string;
  asOfUtc?: string;
}

export interface LivePricesResponse {
  quotes: LiveQuote[];
  source: PriceSource;
  market_open: boolean;
  market_status: MarketStatus;
  updated_at: string;
  active_alerts: number;
  dataMode?: DataMode;
}

export interface StockHeadlineRef {
  headline: string;
  url: string;
  channel: ChannelId;
  timestamp_utc: string;
  publisher?: string;
  impact_matches?: NewsItem["impact_matches"];
}
export type CausalStatus = "FEED_UNAVAILABLE" | "POLICY_MATCH" | "NEWS_MATCH" | "DARK_HORSE_NO_MATCH" | "BASELINE";

export interface StockCycleMetric {
  ticker: UniverseTicker;
  name: string;
  price: number;
  change_pct: number;
  v_e: number;
  epsilon: number;
  ifs: number;
  i_p: number;
  boardroom_prob: { bull: number; neutral: number; bear: number };
  sigma: number;
  delta_price_pct: number;
  delta_v_e: number;
  news_count_10m: number;
  news_count_4h: number;
  channel_consensus: number;
  channels: ChannelId[];
  sentiment_score: number;
  latest_headlines: StockHeadlineRef[];
  zero_news_anomaly: boolean;
  bucket?: TelemetryBucket;
  causal_status?: CausalStatus;
}

export interface CycleSnapshot {
  cycle_at: string;
  previous_cycle_at: string | null;
  next_cycle_at: string;
  price_source: PriceSource;
  coverage_complete: boolean;
  plugins_online: number;
  plugins_total: number;
  stocks_scanned: number;
  stocks: StockCycleMetric[];
}

export function getMarketSession(now = new Date()): { market_open: boolean; market_status: MarketStatus } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const weekday = parts.find(p => p.type === "weekday")?.value ?? "Mon";
  const hour = Number(parts.find(p => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find(p => p.type === "minute")?.value ?? "0");
  if (weekday === "Sat" || weekday === "Sun") return { market_open: false, market_status: "CLOSED" };
  const mins = hour * 60 + minute;
  if (mins >= 570 && mins < 960) return { market_open: true, market_status: "OPEN" };
  if (mins >= 240 && mins < 570) return { market_open: false, market_status: "PRE-MARKET" };
  if (mins >= 960 && mins < 1200) return { market_open: false, market_status: "AFTER-HOURS" };
  return { market_open: false, market_status: "CLOSED" };
}

function round(n: number, decimals = 2) {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

export function computeStockMetric(
  quote: LiveQuote,
  newsItems: NewsItem[],
  prev: StockCycleMetric | undefined,
  nowMs: number,
  coverageComplete: boolean,
): StockCycleMetric {
  const matched = newsItems.filter(item => item.matched_tickers.includes(quote.ticker));
  const items10m = matched.filter(item => {
    const age = nowMs - Date.parse(item.timestamp_utc);
    return age >= 0 && age <= 600_000;
  });
  const items4h = matched.filter(item => {
    const age = nowMs - Date.parse(item.timestamp_utc);
    return age >= 0 && age <= 14_400_000;
  });
  const channels = [...new Set(items4h.flatMap(i => i.channels))];
  const networks = [...new Set(items4h.flatMap(i => i.networks))];
  const sentiment = items4h.length
    ? round(items4h.reduce((acc, i) => acc + i.sentiment_score, 0) / items4h.length, 2)
    : 0;

  const spark = quote.spark.length >= 2 ? quote.spark : [quote.prev_close, quote.price];
  const returns: number[] = [];
  for (let i = 1; i < spark.length; i++) {
    const prevVal = spark[i - 1] ?? quote.prev_close;
    const currVal = spark[i] ?? quote.price;
    if (prevVal > 0) returns.push((currVal - prevVal) / prevVal);
  }
  const mean = returns.length ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const variance = returns.length
    ? returns.reduce((a, r) => a + (r - mean) ** 2, 0) / returns.length
    : 0;
  const realizedVol = Math.sqrt(variance) * Math.sqrt(78) * 100;
  const absMove = Math.abs(quote.change_pct);
  const v_e = round(Math.max(0.8, realizedVol * 0.7 + absMove * 0.45), 2);
  const expectedFromNews = Math.min(3.5, items4h.length * 0.35 + networks.length * 0.25);
  const epsilon = round(Math.max(0, absMove - expectedFromNews), 2);
  const sigma = round((quote.change_pct / Math.max(0.85, v_e * 0.65)), 2);
  const ifs = Math.min(0.99, Math.max(0.12, Math.round((0.35 + Math.abs(sigma) * 0.14 + networks.length * 0.06) * 100) / 100));
  const i_p = round(Math.max(0.15, Math.min(0.98, 0.88 - Math.min(0.6, variance * 1200))), 2);

  const directionalBias = Math.max(-0.35, Math.min(0.35, quote.change_pct * 0.06 + sentiment * 0.2));
  const bull = Math.max(5, Math.min(70, Math.round((0.35 + directionalBias) * 100)));
  const bear = Math.max(5, Math.min(70, Math.round((0.35 - directionalBias) * 100)));
  const neutral = 100 - bull - bear;

  const zero_news_anomaly =
    quote.source === "yahoo" &&
    coverageComplete &&
    (v_e >= 3 || ifs >= 0.75) &&
    items4h.length === 0;

  return {
    ticker: quote.ticker,
    name: TICKER_NAMES[quote.ticker],
    price: quote.price,
    change_pct: quote.change_pct,
    v_e,
    epsilon,
    ifs,
    i_p,
    boardroom_prob: { bull, neutral, bear },
    sigma,
    delta_price_pct: prev ? round(quote.change_pct - prev.change_pct, 2) : 0,
    delta_v_e: prev ? round(v_e - prev.v_e, 2) : 0,
    news_count_10m: items10m.length,
    news_count_4h: items4h.length,
    channel_consensus: networks.length,
    channels,
    sentiment_score: sentiment,
    latest_headlines: items4h.slice(0, 5).map(i => ({
      headline: i.headline,
      url: i.url,
      channel: i.channel,
      timestamp_utc: i.timestamp_utc,
      ...(i.publisher ? { publisher: i.publisher } : {}),
      ...(i.impact_matches ? { impact_matches: i.impact_matches } : {}),
    })),
    zero_news_anomaly,
    bucket: classifyTelemetryBucket(v_e, ifs),
    causal_status: !coverageComplete ? "FEED_UNAVAILABLE" : items4h.some(i => i.channel === "sec" || i.channel === "centralbank" || i.impact_matches?.some(match => match.layer === "POLICY_EXPERIMENTAL")) ? "POLICY_MATCH" : items4h.length > 0 ? "NEWS_MATCH" : zero_news_anomaly ? "DARK_HORSE_NO_MATCH" : "BASELINE",
  };
}

import { createFileRoute } from "@tanstack/react-router";
import { NEUROQUANT_100_UNIVERSE, yahooSymbol, type UniverseTicker } from "@/lib/universe";
import { getLivePrices } from "@/lib/market.server";

const supportedRanges = {
  "1m": "1d",
  "1h": "1mo",
  "1d": "1d",
  "1w": "5d",
  "1mo": "1mo",
  "6mo": "6mo",
  "1y": "1y",
  "3y": "3y",
  "5y": "5y",
  "10y": "10y",
  max: "max",
} as const;

const intervals: Record<keyof typeof supportedRanges, string> = {
  "1m": "1m",
  "1h": "60m",
  "1d": "5m",
  "1w": "60m",
  "1mo": "1d",
  "6mo": "1d",
  "1y": "1d",
  "3y": "1wk",
  "5y": "1wk",
  "10y": "1mo",
  max: "1mo",
};

const historyIntervals: Record<keyof typeof supportedRanges, number> = {
  "1m": 60,
  "1h": 3_600,
  "1d": 300,
  "1w": 3_600,
  "1mo": 86_400,
  "6mo": 86_400,
  "1y": 86_400,
  "3y": 604_800,
  "5y": 604_800,
  "10y": 2_592_000,
  max: 2_592_000,
};

function demoHistory(ticker: UniverseTicker, range: keyof typeof supportedRanges, currentPrice: number) {
  const counts: Record<keyof typeof supportedRanges, number> = {
    "1m": 60, "1h": 32, "1d": 78, "1w": 35, "1mo": 22, "6mo": 126, "1y": 252, "3y": 156, "5y": 260, "10y": 120, max: 240,
  };
  let seed = 2166136261;
  for (const character of `${ticker}:${range}`) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  const count = counts[range];
  const step = historyIntervals[range];
  const now = Math.floor(Date.now() / 1000);
  let close = currentPrice * 0.92;
  const points = Array.from({ length: count }, (_, index) => {
    const open = close;
    const phase = index + (seed >>> 0) % 97;
    const drift = Math.sin(phase * 0.19) * 0.003 + Math.cos(phase * 0.071) * 0.0018;
    close = Math.max(0.01, close * (1 + drift));
    if (index === count - 1) close = currentPrice;
    const amplitude = 0.001 + ((phase % 13) / 13_000);
    const timestamp = now - (count - index - 1) * step;
    return {
      time: timestamp,
      open,
      high: Math.max(open, close) * (1 + amplitude),
      low: Math.min(open, close) * (1 - amplitude),
      close,
      volume: 50_000 + ((phase * 7_919) % 4_500_000),
    };
  });
  return points;
}

export const Route = createFileRoute("/api/prices/history")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const ticker = url.searchParams.get("ticker");
        const range = url.searchParams.get("range") as keyof typeof supportedRanges | null;
        if (!ticker || !(NEUROQUANT_100_UNIVERSE as readonly string[]).includes(ticker)) {
          return Response.json({ error: "Ticker is not in the covered universe" }, { status: 400 });
        }
        if (!range || !Object.hasOwn(supportedRanges, range)) {
          return Response.json({ error: "Unsupported historical range" }, { status: 400 });
        }

        try {
          const yahooUrl = new URL(
            `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol(ticker))}`,
          );
          yahooUrl.searchParams.set("range", supportedRanges[range]);
          yahooUrl.searchParams.set("interval", intervals[range]);
          yahooUrl.searchParams.set("events", "history");
          const response = await fetch(yahooUrl, {
            headers: { "User-Agent": "Mozilla/5.0 NeuroQuant/1.0" },
            signal: AbortSignal.timeout(12_000),
          });
          if (!response.ok) throw new Error("Historical data provider returned an error");
          const payload = (await response.json()) as {
            chart?: {
              error?: { description?: string } | null;
              result?: Array<{
                timestamp?: number[];
                indicators?: {
                  quote?: Array<{
                    open?: Array<number | null>;
                    high?: Array<number | null>;
                    low?: Array<number | null>;
                    close?: Array<number | null>;
                    volume?: Array<number | null>;
                  }>;
                };
              }> | null;
            };
          };
          const result = payload.chart?.result?.[0];
          if (payload.chart?.error || !result) throw new Error("Historical data is unavailable");
          const timestamps = result.timestamp ?? [];
          const quote = result.indicators?.quote?.[0];
          const closes = quote?.close ?? [];
          const opens = quote?.open ?? [];
          const highs = quote?.high ?? [];
          const lows = quote?.low ?? [];
          const volumes = quote?.volume ?? [];
          const points = timestamps.flatMap((timestamp, index) => {
            const close = closes[index];
            if (typeof close !== "number" || !Number.isFinite(close)) return [];
            const open = typeof opens[index] === "number" ? opens[index] as number : close;
            return [{
              time: timestamp,
              open,
              high: typeof highs[index] === "number" ? highs[index] as number : Math.max(open, close),
              low: typeof lows[index] === "number" ? lows[index] as number : Math.min(open, close),
              close,
              volume: typeof volumes[index] === "number" ? volumes[index] as number : 0,
            }];
          });
          if (points.length < 2) throw new Error("Historical data is incomplete");
          return Response.json(
            {
              ticker: ticker as UniverseTicker,
              range,
              points,
              source: "yahoo",
              updated_at: new Date().toISOString(),
            },
            {
              headers: { "Cache-Control": "s-maxage=60, stale-while-revalidate=300" },
            },
          );
        } catch {
          const live = await getLivePrices().catch(() => undefined);
          const currentPrice = live?.quotes.find((quote) => quote.ticker === ticker)?.price ?? 100;
          return Response.json(
            {
              ticker: ticker as UniverseTicker,
              range,
              points: demoHistory(ticker as UniverseTicker, range, currentPrice),
              source: "simulated",
              updated_at: new Date().toISOString(),
            },
            { headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=60" } },
          );
        }
      },
    },
  },
});

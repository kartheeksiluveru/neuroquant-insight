import { createFileRoute } from "@tanstack/react-router";
import { NEUROQUANT_100_UNIVERSE, yahooSymbol, type UniverseTicker } from "@/lib/universe";
import { getLivePrices } from "@/lib/market.server";

type Fundamentals = {
  ticker: UniverseTicker;
  source: "yahoo" | "demo-fallback";
  updated_at: string;
  market_cap: number | null;
  current_price: number | null;
  high_52_week: number | null;
  low_52_week: number | null;
  pe_ratio: number | null;
  book_value: number | null;
  dividend_yield: number | null;
  roce: number | null;
  roe: number | null;
  face_value: number | null;
};

const CACHE_TTL = 86_400_000;
const cache = new Map<UniverseTicker, { expiresAt: number; value: Fundamentals }>();

function hashTicker(ticker: string) {
  let hash = 2166136261;
  for (const char of ticker) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

async function demoFallback(ticker: UniverseTicker): Promise<Fundamentals> {
  const quoteData = await getLivePrices().catch(() => undefined);
  const quote = quoteData?.quotes.find((item) => item.ticker === ticker);
  const seed = hashTicker(ticker);
  const price = quote?.price ?? 50 + (seed % 400);
  const swing = 1 + ((seed >>> 4) % 24) / 100;
  return {
    ticker,
    source: "demo-fallback",
    updated_at: new Date().toISOString(),
    market_cap: (5 + (seed % 495)) * 1_000_000_000,
    current_price: price,
    high_52_week: price * (1 + swing),
    low_52_week: price * Math.max(0.3, 1 - swing * 0.78),
    pe_ratio: 7 + (seed % 4800) / 100,
    book_value: price * (0.12 + ((seed >>> 8) % 88) / 100),
    dividend_yield: (seed % 450) / 100,
    roce: 2 + ((seed >>> 9) % 2800) / 100,
    roe: 3 + ((seed >>> 12) % 4200) / 100,
    face_value: [0.01, 0.1, 1, 5, 10][seed % 5] ?? 0.01,
  };
}

function raw(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value && typeof value === "object" && "raw" in value) {
    const rawValue = (value as { raw?: unknown }).raw;
    return typeof rawValue === "number" && Number.isFinite(rawValue) ? rawValue : null;
  }
  return null;
}

async function getFundamentals(ticker: UniverseTicker): Promise<Fundamentals> {
  const current = cache.get(ticker);
  if (current && current.expiresAt > Date.now()) return current.value;

  let data: Fundamentals;
  try {
    const url = new URL(`https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(yahooSymbol(ticker))}`);
    url.searchParams.set("modules", "price,summaryDetail,defaultKeyStatistics,financialData");
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; NeuroQuant/1.0)", Accept: "application/json" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error("Yahoo fundamentals unavailable");
    const payload = (await response.json()) as {
      quoteSummary?: {
        result?: Array<Record<string, Record<string, unknown>>> | null;
        error?: unknown;
      };
    };
    const result = payload.quoteSummary?.result?.[0];
    if (!result) throw new Error("Yahoo fundamentals unavailable");
    const price = result["price"] ?? {};
    const summary = result["summaryDetail"] ?? {};
    const statistics = result["defaultKeyStatistics"] ?? {};
    const financial = result["financialData"] ?? {};
    const dividend = raw(summary["dividendYield"]);
    data = {
      ticker,
      source: "yahoo",
      updated_at: new Date().toISOString(),
      market_cap: raw(price["marketCap"]),
      current_price: raw(price["regularMarketPrice"]),
      high_52_week: raw(summary["fiftyTwoWeekHigh"]),
      low_52_week: raw(summary["fiftyTwoWeekLow"]),
      pe_ratio: raw(statistics["trailingPE"]),
      book_value: raw(statistics["bookValue"]),
      dividend_yield: dividend === null ? null : dividend * 100,
      roce: raw(financial["returnOnCapital"]),
      roe: raw(financial["returnOnEquity"]),
      face_value: raw(statistics["faceValue"]),
    };
  } catch {
    data = await demoFallback(ticker);
  }

  cache.set(ticker, { expiresAt: Date.now() + CACHE_TTL, value: data });
  return data;
}

export const Route = createFileRoute("/api/fundamentals")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const ticker = new URL(request.url).searchParams.get("ticker");
        if (!ticker || !(NEUROQUANT_100_UNIVERSE as readonly string[]).includes(ticker)) {
          return Response.json({ error: "Ticker is not in the covered universe" }, { status: 400 });
        }
        return Response.json(await getFundamentals(ticker as UniverseTicker), {
          headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" },
        });
      },
    },
  },
});

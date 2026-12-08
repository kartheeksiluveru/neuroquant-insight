import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { NEUROQUANT_100_UNIVERSE, TICKER_NAMES, type UniverseTicker } from "@/lib/universe";
import type { CycleSnapshot, LivePricesResponse, LiveQuote, StockCycleMetric } from "@/lib/market";

function seededQuote(ticker: UniverseTicker): LiveQuote {
  let hash = 2166136261;
  for (const char of ticker) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const base = 35 + ((hash >>> 0) % 450);
  const delta = Math.sin((hash >>> 0) / 1000) * 2.1;
  const price = Math.round((base + delta) * 100) / 100;
  const spark = Array.from(
    { length: 24 },
    (_, index) =>
      Math.round((price + Math.sin(index * 0.71 + (hash % 13)) * price * 0.009) * 100) / 100,
  );
  return {
    ticker,
    name: TICKER_NAMES[ticker],
    price,
    prev_close: Math.round((price / (1 + delta / 100)) * 100) / 100,
    change_pct: Math.round(delta * 100) / 100,
    bid: Math.round((price - price * 0.0003) * 100) / 100,
    ask: Math.round((price + price * 0.0003) * 100) / 100,
    spark,
    source: "simulated",
    updated_at: new Date(0).toISOString(),
    asOfUtc: new Date(0).toISOString(),
  };
}

const fallbackQuotes = NEUROQUANT_100_UNIVERSE.map(seededQuote);
const fallbackPrices: LivePricesResponse = {
  quotes: fallbackQuotes,
  source: "simulated",
  market_open: false,
  market_status: "CLOSED",
  updated_at: new Date(0).toISOString(),
  active_alerts: 0,
  dataMode: "SIMULATED_SANDBOX",
};

export function useNeuroQuantLive(paused: boolean) {
  const [isVisible, setIsVisible] = useState(() =>
    typeof document === "undefined" ? true : document.visibilityState === "visible",
  );
  const [pollingReady, setPollingReady] = useState(false);

  // Let the seeded terminal paint before opening live provider requests. This keeps
  // the first frame responsive while live values hydrate immediately afterward.
  useEffect(() => {
    if (typeof window === "undefined") return;
    let timeoutId: number | undefined;
    const frameId = window.requestAnimationFrame(() => {
      timeoutId = window.setTimeout(() => setPollingReady(true), 180);
    });
    return () => {
      window.cancelAnimationFrame(frameId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    const updateVisibility = () => setIsVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", updateVisibility);
    window.addEventListener("focus", updateVisibility);
    return () => {
      document.removeEventListener("visibilitychange", updateVisibility);
      window.removeEventListener("focus", updateVisibility);
    };
  }, []);

  const pollingEnabled = pollingReady && isVisible;
  const pricePollingEnabled = pollingEnabled && !paused;
  const prices = useQuery({
    queryKey: ["neuroquant", "prices"],
    queryFn: async (): Promise<LivePricesResponse> => {
      const response = await fetch("/api/prices/live", { cache: "no-store" });
      if (!response.ok) throw new Error("Live quotes unavailable");
      return response.json() as Promise<LivePricesResponse>;
    },
    initialData: fallbackPrices,
    enabled: pricePollingEnabled,
    refetchInterval: pricePollingEnabled ? 5_000 : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: pricePollingEnabled,
    staleTime: 0,
    retry: 0,
  });
  const telemetry = useQuery({
    queryKey: ["neuroquant", "telemetry"],
    queryFn: async (): Promise<CycleSnapshot> => {
      const response = await fetch("/api/telemetry", { cache: "no-store" });
      if (!response.ok) throw new Error("Telemetry unavailable");
      return response.json() as Promise<CycleSnapshot>;
    },
    enabled: pollingEnabled,
    refetchInterval: pollingEnabled ? 30_000 : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: pollingEnabled,
    retry: 0,
  });
  const refresh = async () => Promise.all([prices.refetch(), telemetry.refetch()]);
  return {
    prices: prices.data,
    telemetry: telemetry.data,
    pricesError: prices.isError,
    telemetryError: telemetry.isError,
    refresh,
  };
}

export function fallbackMetric(quote: LiveQuote): StockCycleMetric {
  const sigma = Math.round((quote.change_pct / 0.7) * 100) / 100;
  return {
    ticker: quote.ticker,
    name: quote.name,
    price: quote.price,
    change_pct: quote.change_pct,
    v_e: Math.max(0.8, Math.round((Math.abs(quote.change_pct) * 0.7 + 1.1) * 100) / 100),
    epsilon: Math.max(0, Math.round((Math.abs(quote.change_pct) - 0.5) * 100) / 100),
    ifs: Math.min(0.99, Math.max(0.12, Math.round((0.35 + Math.abs(sigma) * 0.14) * 100) / 100)),
    i_p: 0.88,
    boardroom_prob: { bull: 42, neutral: 29, bear: 29 },
    sigma,
    delta_price_pct: 0,
    delta_v_e: 0,
    news_count_10m: 0,
    news_count_4h: 0,
    channel_consensus: 0,
    channels: [],
    sentiment_score: 0,
    latest_headlines: [],
    zero_news_anomaly: false,
    bucket: "MODERATE",
    causal_status: "FEED_UNAVAILABLE",
  };
}

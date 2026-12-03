import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LiveHeroTerminal } from "@/components/live-hero-terminal";
import { DirectionalOutlook } from "@/components/directional-outlook";
import { NEUROQUANT_100_UNIVERSE, TICKER_NAMES, type UniverseTicker } from "@/lib/universe";
import type { LiveQuote, StockCycleMetric } from "@/lib/market";
import { useNeuroQuantLive } from "@/hooks/useNeuroQuantLive";
import { useLiquidGlass } from "@/hooks/useLiquidGlass";
import { formatEasternTime } from "@/lib/format-time";
import { TELEMETRY_THRESHOLDS } from "@/lib/telemetry-config";

type RangeKey = "1mo" | "6mo" | "1y" | "3y" | "5y" | "10y" | "max";
type HistoryPoint = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};
type HistoryResponse = {
  ticker: UniverseTicker;
  range: RangeKey;
  points: HistoryPoint[];
  source: "yahoo" | "simulated";
  updated_at: string;
};
type FilterKey = "all" | "pinned" | "zero-news" | "high-ifs" | "gainers" | "losers" | "alerts";
type Thresholds = { ve: number; ifs: number };

const ranges: { key: RangeKey; label: string }[] = [
  { key: "1mo", label: "1M" },
  { key: "6mo", label: "6M" },
  { key: "1y", label: "1Y" },
  { key: "3y", label: "3Y" },
  { key: "5y", label: "5Y" },
  { key: "10y", label: "10Y" },
  { key: "max", label: "MAX" },
];
const initialWatchlist: UniverseTicker[] = ["AAPL", "NVDA", "MSFT"];
const DEFAULT_THRESHOLDS: Thresholds = { ve: TELEMETRY_THRESHOLDS.veAnomaly, ifs: TELEMETRY_THRESHOLDS.ifsAnomaly };
const WATCHLIST_KEY = "neuroquant.watchlist.v1";
const THRESHOLDS_KEY = "neuroquant.thresholds.v1";
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function validTicker(value: unknown): value is UniverseTicker {
  return (
    typeof value === "string" && (NEUROQUANT_100_UNIVERSE as readonly string[]).includes(value)
  );
}

function quotePath(quote: LiveQuote) {
  const values = quote.spark.length > 1 ? quote.spark : [quote.prev_close, quote.price];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = max - min || Math.max(0.01, max * 0.005);
  return values
    .map(
      (value, index) =>
        `${(index / (values.length - 1)) * 1000},${170 - ((value - min) / spread) * 145}`,
    )
    .join(" ");
}

function miniSparkline(values: number[]) {
  const finiteValues = values.filter(Number.isFinite);
  const points = finiteValues.length > 1 ? finiteValues : [0, 0];
  const min = Math.min(...points);
  const max = Math.max(...points);
  const spread = max - min || Math.max(0.01, Math.abs(max) * 0.005);
  const coordinates = points.map((value, index) => ({
    x: 5 + (index / (points.length - 1)) * 130,
    y: 28 - ((value - min) / spread) * 19,
  }));
  const line = coordinates.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const first = coordinates[0] ?? { x: 5, y: 28 };
  const last = coordinates.at(-1) ?? { x: 135, y: 28 };
  const area = `M ${first.x},34 L ${coordinates.map((point) => `${point.x},${point.y}`).join(" L ")} L ${last.x},34 Z`;
  return { line, area, last: coordinates.at(-1) ?? { x: 135, y: 28 } };
}

function historyPath(points: HistoryPoint[]) {
  const values = points.map((point) => point.close).filter(Number.isFinite);
  if (values.length < 2) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = max - min || Math.max(0.01, max * 0.005);
  return values
    .map(
      (value, index) =>
        `${(index / (values.length - 1)) * 1000},${145 - ((value - min) / spread) * 115}`,
    )
    .join(" ");
}

function movingAverage(values: number[], windowSize: number) {
  return values.map((_, index) => {
    if (index + 1 < windowSize) return Number.NaN;
    const window = values.slice(index + 1 - windowSize, index + 1);
    if (window.some((value) => !Number.isFinite(value))) return Number.NaN;
    return window.reduce((sum, value) => sum + value, 0) / windowSize;
  });
}

function MetricValue({ metric, thresholds }: { metric: StockCycleMetric; thresholds: Thresholds }) {
  const active = metric.v_e >= thresholds.ve;
  return (
    <span className={`terminal-metric ${active ? "is-alert" : ""}`}>
      {number.format(metric.v_e)}σ
    </span>
  );
}

function PriceCell({ quote }: { quote: LiveQuote | undefined }) {
  const previousPrice = useRef<number | undefined>(undefined);
  const [flash, setFlash] = useState<"up" | "down" | "">("");
  const currentPrice = quote?.price;

  useEffect(() => {
    if (currentPrice === undefined) return;
    const previous = previousPrice.current;
    previousPrice.current = currentPrice;
    if (previous === undefined || previous === currentPrice) return;
    setFlash(currentPrice > previous ? "up" : "down");
    const timeout = window.setTimeout(() => setFlash(""), 800);
    return () => window.clearTimeout(timeout);
  }, [currentPrice]);

  return (
    <td className={`price-cell ${flash ? `tick-${flash}` : ""}`}>
      {quote ? money.format(quote.price) : "—"}
      <small className={quote && quote.change_pct >= 0 ? "positive-cell" : "negative-cell"}>
        {quote ? `${quote.change_pct >= 0 ? "+" : ""}${number.format(quote.change_pct)}% DAY` : "—"}
      </small>
    </td>
  );
}

export function LiveMarketConsole() {
  const [paused, setPaused] = useState(false);
  const { prices, telemetry, pricesError, telemetryError, refresh } = useNeuroQuantLive(paused);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [watchlist, setWatchlist] = useState<UniverseTicker[]>(initialWatchlist);
  const [thresholds, setThresholds] = useState<Thresholds>(DEFAULT_THRESHOLDS);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [selected, setSelected] = useState<UniverseTicker | null>(null);
  const [activeTicker, setActiveTicker] = useState<UniverseTicker>("AAPL");
  const [range, setRange] = useState<RangeKey>("1mo");
  const [scanMessage, setScanMessage] = useState("");
  const [scanBusy, setScanBusy] = useState(false);
  const [secondsToCycle, setSecondsToCycle] = useState(600);
  const chartTriggerRef = useRef<HTMLButtonElement | null>(null);
  const statsGlassRef = useLiquidGlass<HTMLDivElement>();
  const universeGlassRef = useLiquidGlass<HTMLDivElement>();
  const thresholdsGlassRef = useLiquidGlass<HTMLElement>();
  const cycleGlassRef = useLiquidGlass<HTMLElement>();
  const deepDiveGlassRef = useLiquidGlass<HTMLElement>();

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>(".console-search input")?.focus();
      }
    };
    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  useEffect(() => {
    const handleTickerSelection = (event: Event) => {
      const ticker = (event as CustomEvent<unknown>).detail;
      if (validTicker(ticker)) setActiveTicker(ticker);
    };
    window.addEventListener("neuroquant:select-ticker", handleTickerSelection);
    return () => window.removeEventListener("neuroquant:select-ticker", handleTickerSelection);
  }, []);

  useEffect(() => {
    try {
      const savedWatchlist: unknown = JSON.parse(
        window.localStorage.getItem(WATCHLIST_KEY) ?? "null",
      );
      const savedThresholds: unknown = JSON.parse(
        window.localStorage.getItem(THRESHOLDS_KEY) ?? "null",
      );
      if (Array.isArray(savedWatchlist)) {
        const safeList = savedWatchlist.filter(validTicker);
        if (safeList.length) setWatchlist([...new Set(safeList)]);
      }
      if (savedThresholds && typeof savedThresholds === "object") {
        const value = savedThresholds as Partial<Thresholds>;
        setThresholds({
          ve:
            typeof value.ve === "number"
              ? Math.min(6, Math.max(1, value.ve))
              : DEFAULT_THRESHOLDS.ve,
          ifs:
            typeof value.ifs === "number"
              ? Math.min(0.98, Math.max(0.45, value.ifs > 1 ? value.ifs / 100 : value.ifs))
              : DEFAULT_THRESHOLDS.ifs,
        });
      }
    } catch {
      // Invalid or unavailable browser storage leaves the defaults in place.
    }
    setPreferencesReady(true);
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;
    try {
      window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
      window.localStorage.setItem(THRESHOLDS_KEY, JSON.stringify(thresholds));
    } catch {
      // Storage can be unavailable in private browsing; the current session remains usable.
    }
  }, [preferencesReady, watchlist, thresholds]);

  useEffect(() => {
    if (!telemetry?.next_cycle_at) return;
    const update = () =>
      setSecondsToCycle(
        Math.max(0, Math.ceil((Date.parse(telemetry.next_cycle_at) - Date.now()) / 1000)),
      );
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [telemetry?.next_cycle_at]);

  const quoteByTicker = useMemo(
    () => new Map((prices?.quotes ?? []).map((quote) => [quote.ticker, quote])),
    [prices?.quotes],
  );
  const metricByTicker = useMemo(
    () => new Map((telemetry?.stocks ?? []).map((metric) => [metric.ticker, metric])),
    [telemetry?.stocks],
  );
  const rows = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return NEUROQUANT_100_UNIVERSE.map((ticker) => ({
      ticker,
      quote: quoteByTicker.get(ticker),
      name: TICKER_NAMES[ticker],
    }))
      .filter(
        (row) =>
          !normalized ||
          row.ticker.toLowerCase().includes(normalized) ||
          row.name.toLowerCase().includes(normalized),
      )
      .filter(({ ticker, quote }) => {
        const metric = metricByTicker.get(ticker);
        if (filter === "pinned") return watchlist.includes(ticker);
        if (filter === "zero-news") return Boolean(metric?.zero_news_anomaly);
        if (filter === "high-ifs") return (metric?.ifs ?? 0) >= thresholds.ifs;
        if (filter === "gainers") return (quote?.change_pct ?? 0) > 0;
        if (filter === "losers") return (quote?.change_pct ?? 0) < 0;
        if (filter === "alerts") {
          return Boolean(
            metric?.zero_news_anomaly &&
            (metric.v_e >= thresholds.ve || metric.ifs >= thresholds.ifs),
          );
        }
        return true;
      })
      .sort(
        (a, b) =>
          Number(watchlist.includes(b.ticker)) - Number(watchlist.includes(a.ticker)) ||
          a.ticker.localeCompare(b.ticker),
      );
  }, [filter, metricByTicker, quoteByTicker, search, thresholds, watchlist]);

  const activeAlerts = (telemetry?.stocks ?? []).filter(
    (metric) =>
      metric.zero_news_anomaly && (metric.v_e >= thresholds.ve || metric.ifs >= thresholds.ifs),
  ).length;
  const thresholdMatches = (telemetry?.stocks ?? []).filter(
    (metric) => metric.v_e >= thresholds.ve || metric.ifs >= thresholds.ifs,
  ).length;
  const currentTime = prices?.updated_at
    ? formatEasternTime(prices.updated_at, true)
    : "—";

  const runCycle = async () => {
    setScanBusy(true);
    setScanMessage("");
    try {
      const response = await fetch("/api/cycle/10m", {
        method: "POST",
        headers: { "x-nq-manual-run": "true" },
      });
      const data = (await response.json()) as {
        status?: string;
        stocks_scanned?: number;
        duration_ms?: number;
        coverage_complete?: boolean;
        error?: string;
      };
      if (!response.ok && response.status !== 409)
        throw new Error(data.error ?? "The scan could not start.");
      setScanMessage(
        response.status === 409
          ? "A cycle is already running."
          : `Cycle ${data.coverage_complete ? "complete" : "partial"} · ${data.stocks_scanned ?? 0}/100 stocks · ${((data.duration_ms ?? 0) / 1000).toFixed(1)}s`,
      );
      await refresh();
    } catch (error) {
      setScanMessage(error instanceof Error ? error.message : "The scan could not start.");
    } finally {
      setScanBusy(false);
    }
  };

  const toggleWatch = (ticker: UniverseTicker) =>
    setWatchlist((current) =>
      current.includes(ticker) ? current.filter((item) => item !== ticker) : [...current, ticker],
    );

  const activeTickerMetric = metricByTicker.get(activeTicker);
  const completePublicCoverage = Boolean(
    telemetry?.coverage_complete && prices && prices.source !== "simulated",
  );
  const activeTickerQuote = quoteByTicker.get(activeTicker);
  const momentum = activeTickerQuote?.change_pct ?? null;
  const latestHeadline = activeTickerMetric?.latest_headlines[0];
  const regime = useMemo(() => {
    if (!telemetry?.stocks.length) return null;
    const average = (key: "bull" | "neutral" | "bear") =>
      telemetry.stocks.reduce((sum, stock) => sum + stock.boardroom_prob[key], 0) /
      telemetry.stocks.length;
    const bull = Math.round(average("bull"));
    const bear = Math.round(average("bear"));
    return { bull, bear, neutral: Math.max(0, 100 - bull - bear) };
  }, [telemetry]);
  const closeChart = () => {
    setSelected(null);
    window.requestAnimationFrame(() => chartTriggerRef.current?.focus());
  };

  return (
    <>
      <LiveHeroTerminal
        ticker={activeTicker}
        onSelectTicker={setActiveTicker}
        paused={paused}
        prices={prices}
        telemetry={telemetry}
        onOpenChart={(trigger) => {
          chartTriggerRef.current = trigger;
          setSelected(activeTicker);
          setRange("1mo");
        }}
      />
      <DirectionalOutlook />
      <section className="live-console" id="watchlist" aria-labelledby="live-console-title">
        <div className="live-console-head">
          <div>
            <span className="card-index">02 — LIVE WATCHLIST</span>
            <h2 id="live-console-title">Live Watchlist.</h2>
            <p className="live-subtitle">
              All 100 covered equities, filterable by alerts, pins, price action, and cycle signals.
            </p>
          </div>
          <div className="live-head-status">
            <span className="universe-live-status">
              <i /> 100 / 100 UNIVERSE • {paused ? "PRICE LOOP PAUSED" : "PRICE LOOP ACTIVE"}
            </span>
            <span className={`market-status ${prices?.market_open ? "market-open" : ""}`}>
              <i /> {prices?.market_status ?? "CONNECTING"}
            </span>
            <span className="source-label">
              {prices?.dataMode === "SIMULATED_SANDBOX" ? "SANDBOX MODE" : prices?.dataMode === "LAST_CLOSE" ? "LAST CLOSE" : prices?.dataMode === "LIVE" ? "LIVE QUOTES" : prices?.dataMode === "DELAYED" ? "DELAYED DATA" : "CONNECTING"}
            </span>
          </div>
        </div>

        <div ref={statsGlassRef} className="live-stats liquid-glass" aria-label="Market summary">
          <div>
            <span>UNIVERSE</span>
            <strong>{NEUROQUANT_100_UNIVERSE.length}</strong>
            <small>covered equities</small>
          </div>
          <div>
            <span>ACTIVE ALERTS</span>
            <strong>{telemetry ? String(activeAlerts).padStart(2, "0") : "—"}</strong>
            <small>{telemetry ? "current thresholds" : "calibrating"}</small>
          </div>
          <div>
            <span>LAST PRICE UPDATE</span>
            <strong className="live-stat-time">{currentTime}</strong>
            <small>{prices?.source === "simulated" ? "fallback snapshot" : "quote feed"}</small>
          </div>
          <div>
            <span>NEXT CYCLE</span>
            <strong>
              {telemetry
                ? `${Math.floor(secondsToCycle / 60)
                    .toString()
                    .padStart(2, "0")}:${(secondsToCycle % 60).toString().padStart(2, "0")}`
                : "—:—"}
            </strong>
            <small>
              {telemetry ? `${telemetry.stocks_scanned} stocks scanned` : "cycle scan pending"}
            </small>
          </div>
        </div>

        <div className="console-toolbar">
          <label className="console-search liquid-glass-chip">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search ticker or company"
              aria-label="Search the 100-stock universe"
            />
            <kbd>⌘ K</kbd>
          </label>
          <div className="console-filters" aria-label="Filter universe">
            {(
              ["all", "pinned", "zero-news", "high-ifs", "gainers", "losers", "alerts"] as const
            ).map((key) => (
              <button
                key={key}
                className={`liquid-glass-chip ${filter === key ? "active" : ""}`}
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
              >
                {key === "all"
                  ? "ALL 100"
                  : key === "pinned"
                    ? "PINNED"
                    : key === "zero-news"
                      ? "ZERO NEWS"
                      : key === "high-ifs"
                        ? "HIGH IFS"
                        : key === "gainers"
                          ? "GAINERS"
                          : key === "losers"
                            ? "LOSERS"
                            : "ALERTS"}
              </button>
            ))}
          </div>
          <button
            className="console-action liquid-glass-chip"
            onClick={() => void refresh()}
            aria-label="Refresh live quotes"
            title="Refresh quotes"
          >
            <span aria-hidden="true">↻</span>
            <span className="refresh-label">Refresh</span>
          </button>
        </div>

        <div className="console-grid">
          <div ref={universeGlassRef} className="universe-panel liquid-glass liquid-glass--hover">
            <div className="universe-panel-top">
              <div>
                <span className="card-index">COVERAGE / 01</span>
                <h3>Universe monitor</h3>
              </div>
              <span className="coverage-count">
                {rows.length} <small>RESULTS</small>
              </span>
            </div>
            {(pricesError || telemetryError) && (
              <p className="feed-notice" role="status">
                {pricesError
                  ? "Live quotes are offline. The labeled demo snapshot is active."
                  : "Cycle data is offline. Live prices remain available."}
              </p>
            )}
            {prices?.source === "simulated" && (
              <p className="feed-notice" role="status">
                Demo prices are active. Cycle signals resume when live feeds return.
              </p>
            )}
            <div className="universe-table-wrap">
              <table className="universe-table">
                <thead>
                  <tr>
                    <th scope="col">PIN</th>
                    <th scope="col">ASSET</th>
                    <th scope="col">PRICE · USD</th>
                    <th scope="col">10M Δ% · Z / Vₑ</th>
                    <th scope="col">IFS · NEWS</th>
                    <th scope="col">TRACE · CHART</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ ticker, quote, name }) => {
                    const metric = metricByTicker.get(ticker);
                    const isWatched = watchlist.includes(ticker);
                    const hasAlert = Boolean(
                      metric?.zero_news_anomaly &&
                      (metric.v_e >= thresholds.ve || metric.ifs >= thresholds.ifs),
                    );

                    return (
                      <tr
                        key={ticker}
                        className={`${isWatched ? "is-watched" : ""} ${hasAlert ? "is-alert" : ""} ${activeTicker === ticker ? "is-active" : ""}`}
                        onClick={() => setActiveTicker(ticker)}
                      >
                        <td className="pin-column">
                          <button
                            className="watch-toggle"
                            onClick={() => toggleWatch(ticker)}
                            aria-label={`${isWatched ? "Unpin" : "Pin"} ${ticker}`}
                            aria-pressed={isWatched}
                          >
                            {isWatched ? "◆" : "◇"}
                          </button>
                        </td>
                        <td>
                          <button className="asset-cell" onClick={() => setActiveTicker(ticker)}>
                            <strong>{ticker}</strong>
                            <small>{name}</small>
                          </button>
                        </td>
                        <PriceCell quote={quote} />
                        <td
                          className={
                            metric && metric.delta_price_pct >= 0
                              ? "positive-cell delta-cell"
                              : "negative-cell delta-cell"
                          }
                        >
                          {metric ? (
                            <>
                              <strong>
                                {metric.delta_price_pct >= 0 ? "+" : ""}
                                {number.format(metric.delta_price_pct)}%
                              </strong>
                              <small>
                                Z {number.format(metric.sigma)} · Vₑ {number.format(metric.v_e)}
                              </small>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="ifs-cell">
                          {metric ? (
                            <>
                              <strong>{metric.ifs.toFixed(2)}</strong>
                              <small className={metric.zero_news_anomaly ? "nq-anomaly" : ""}>
                                {metric.zero_news_anomaly
                                  ? "NO MATCHED CATALYSTS"
                                  : `${metric.news_count_10m} NEWS · ${metric.channel_consensus} PLUGINS`}
                              </small>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="mini-spark-cell">
                          {quote ? (
                            (() => {
                              const trend = miniSparkline(
                                quote.spark.length > 1 ? quote.spark : [quote.prev_close, quote.price],
                              );
                              const trendClass = quote.change_pct >= 0 ? "spark-up" : "spark-down";
                              return (
                                <svg
                                  className={`mini-spark ${trendClass}`}
                                  viewBox="0 0 140 38"
                                  role="img"
                                  aria-label={`${ticker} intraday price trend ${quote.change_pct >= 0 ? "up" : "down"} ${number.format(Math.abs(quote.change_pct))} percent`}
                                  preserveAspectRatio="none"
                                >
                                  <path className="mini-spark-area" d={trend.area} />
                                  <polyline className="mini-spark-line" points={trend.line} />
                                  <circle className="mini-spark-end" cx={trend.last.x} cy={trend.last.y} r="2.4" />
                                </svg>
                              );
                            })()
                          ) : (
                            <span className="mini-spark-empty">Waiting for quote</span>
                          )}
                          <button
                            className="view-chart"
                            onClick={(event) => {
                              event.stopPropagation();
                              setActiveTicker(ticker);
                              chartTriggerRef.current = event.currentTarget;
                              setSelected(ticker);
                              setRange("1mo");
                            }}
                          >
                            View Chart
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {rows.length === 0 && (
                <div className="universe-empty">
                  No matching stocks. Try a different ticker or filter.
                </div>
              )}
            </div>
            <div className="universe-foot">
              <span>Prices refresh every 5 seconds while this tab is active.</span>
              <span>{watchlist.length} saved to your radar</span>
            </div>
          </div>
        </div>
      </section>
      <section
        className="live-console threshold-studio"
        id="threshold-studio"
        aria-labelledby="threshold-studio-title"
      >
        <div className="live-console-head">
          <div>
            <span className="card-index">03 — THRESHOLD STUDIO</span>
            <h2 id="threshold-studio-title">Threshold Studio.</h2>
            <p className="live-subtitle">
              Calibrate signal thresholds and inspect the selected asset across five evaluation
              layers.
            </p>
          </div>
          <span className="saved-indicator">
            <i /> AUTO-SAVED • ASI CALIBRATION
          </span>
        </div>
        <div className="studio-grid">
          <aside ref={thresholdsGlassRef} className="signal-panel liquid-glass liquid-glass--hover" aria-labelledby="signal-title">
            <div className="universe-panel-top">
              <div>
                <span className="card-index">SECTION 02 / THRESHOLD STUDIO</span>
                <h3 id="signal-title">Signal thresholds</h3>
              </div>
              <span className="saved-indicator">
                <i /> SAVED
              </span>
            </div>
            <p className="signal-intro">
              Tune the alert sensitivity. Settings are saved in this browser.
            </p>
            <label className="threshold-control">
              <span>
                <b>Volatility expectancy</b>
                <strong>{thresholds.ve.toFixed(1)}σ</strong>
              </span>
              <input
                type="range"
                min="1"
                max="6"
                step="0.1"
                value={thresholds.ve}
                onChange={(event) =>
                  setThresholds((value) => ({ ...value, ve: Number(event.target.value) }))
                }
                aria-label="Volatility expectancy threshold"
              />
              <small>
                <span>MORE SIGNALS</span>
                <span>HIGHER CONVICTION</span>
              </small>
            </label>
            <label className="threshold-control">
              <span>
                <b>Informed flow score</b>
                <strong>{thresholds.ifs.toFixed(2)}</strong>
              </span>
              <input
                type="range"
                min="0.45"
                max="0.98"
                step="0.01"
                value={thresholds.ifs}
                onChange={(event) =>
                  setThresholds((value) => ({ ...value, ifs: Number(event.target.value) }))
                }
                aria-label="Informed flow score threshold"
              />
              <small>
                <span>WIDER NET</span>
                <span>HIGHER CONVICTION</span>
              </small>
            </label>
            <div className="threshold-summary">
              <span className="threshold-summary-count">
                {telemetry ? String(activeAlerts).padStart(2, "0") : "—"}
              </span>
              <span>
                {telemetry
                  ? `${thresholdMatches} ${thresholdMatches === 1 ? "stock meets" : "stocks meet"} the current thresholds`
                  : "Threshold monitor is calibrating."}
              </span>
            </div>
            <p className="threshold-rule-summary">
              Alert when Vₑ ≥ {thresholds.ve.toFixed(2)}σ or IFS ≥{" "}
              {thresholds.ifs.toFixed(2)} with no verified public catalyst.
            </p>
          </aside>
          <aside ref={cycleGlassRef} className="signal-panel stream-cycle-panel liquid-glass liquid-glass--hover" aria-labelledby="cycle-panel-title">
            <div className="universe-panel-top">
              <div>
                <span className="card-index">STREAM CONTROL / 10 MINUTE CYCLE</span>
                <h3 id="cycle-panel-title">Live cycle</h3>
              </div>
              <span className="cycle-countdown">
                {telemetry
                  ? `${Math.floor(secondsToCycle / 60)
                      .toString()
                      .padStart(2, "0")}:${(secondsToCycle % 60).toString().padStart(2, "0")}`
                  : "—:—"}
              </span>
            </div>
            <div className="cycle-meta">
              <span>LAST SCAN</span>
              <strong>
                {telemetry
                  ? formatEasternTime(telemetry.cycle_at)
                  : "No scan yet"}
              </strong>
              <span>NEWS &amp; POLICY FEEDS</span>
              <strong>
                {telemetry
                  ? `${telemetry.plugins_online} / ${telemetry.plugins_total} online`
                  : "Checking feeds"}
              </strong>
              <span>UNIVERSE COVERAGE</span>
              <strong>
                {telemetry
                  ? `${telemetry.stocks_scanned} / 100 ${telemetry.coverage_complete ? "complete" : "partial"}`
                  : "First scan pending"}
              </strong>
            </div>
            <button className="cycle-button" onClick={() => void runCycle()} disabled={scanBusy}>
              {scanBusy ? (
                <>
                  <i className="button-spinner" /> Scanning universe…
                </>
              ) : (
                <>
                  Run cycle scan <span>→</span>
                </>
              )}
            </button>
            <div className="cycle-state" aria-live="polite">
              {scanMessage || "Runs a fresh pass across tracked prices, news, and filings."}
            </div>
            <button
              className="pause-button"
              onClick={() => setPaused((value) => !value)}
              aria-pressed={paused}
            >
              <span className={`pause-indicator ${paused ? "paused" : ""}`} />
              <span>{paused ? "Resume" : "Pause"} price stream</span>
              <small>{paused ? "PAUSED" : "ACTIVE"}</small>
            </button>
            {paused && (
              <span className="pause-note">
                Price polling is paused. Cycle telemetry continues updating in the background.
              </span>
            )}
          </aside>
        </div>

        <section ref={deepDiveGlassRef} className="asset-deep-dive liquid-glass liquid-glass--hover" id="boardroom" aria-labelledby="deep-dive-title">
          <header className="deep-dive-heading">
            <div>
              <span className="card-index">SECTION 03 / ASSET DEEP DIVE</span>
              <h3 id="deep-dive-title">
                {activeTicker} <em>· {TICKER_NAMES[activeTicker]}</em>
              </h3>
            </div>
            <div className="deep-dive-status">
              <span className="coverage-count">
                {activeTickerQuote?.source === "yahoo"
                  ? "LIVE PRICE"
                  : activeTickerQuote
                    ? "DEMO PRICE"
                    : "QUOTE SYNCING"}
              </span>
              <span className={`coverage-badge ${completePublicCoverage ? "live" : ""}`}>
                {completePublicCoverage ? "SCAN COMPLETE" : "CALIBRATING"}
              </span>
            </div>
          </header>
          <div className="deep-dive-grid">
            <article>
              <span className="card-index">01 / MACRO REGIME</span>
              <strong>{regime ? `BULL ${regime.bull}%` : "Calibrating"}</strong>
              <p>
                {regime
                  ? `Universe aggregate · neutral ${regime.neutral}% · bear ${regime.bear}%`
                  : "Universe breadth updates after the next completed scan."}
              </p>
            </article>
            <article>
              <span className="card-index">02 / SECTOR CONTAGION</span>
              <strong>
                {activeTickerMetric
                  ? `${number.format(activeTickerMetric.delta_v_e)}σ ΔVₑ`
                  : "Scanning"}
              </strong>
              <p>
                {activeTickerMetric
                  ? `Volatility ${number.format(activeTickerMetric.v_e)}σ · z-score ${number.format(activeTickerMetric.sigma)}`
                  : "Sector-relative volatility updates with cycle data."}
              </p>
            </article>
            <article>
              <span className="card-index">03 / MICROSTRUCTURE</span>
              <strong>
                {activeTickerMetric ? activeTickerMetric.ifs.toFixed(2) : "Baseline flow"}
              </strong>
              <p>
                {activeTickerMetric
                  ? `IFS · invariance ${number.format(activeTickerMetric.i_p)} · ${activeTickerMetric.channel_consensus} distinct channels`
                  : "Flow score and invariance update with the next completed scan."}
              </p>
            </article>
            <article>
              <span className="card-index">04 / MULTI-MODAL NEWS NLP</span>
              <strong>
                {activeTickerMetric
                  ? `${activeTickerMetric.news_count_10m} headlines / 10m`
                  : "Scanning wires"}
              </strong>
              <p>
                {activeTickerMetric
                  ? activeTickerMetric.zero_news_anomaly
                    ? "Zero-catalyst anomaly verified across available public sources."
                    : `${activeTickerMetric.news_count_4h} headlines in 4h · sentiment ${number.format(activeTickerMetric.sentiment_score)}`
                  : "Catalyst and sentiment summaries update with each news cycle."}
              </p>
            </article>
            <article>
              <span className="card-index">05 / ASI PROBABILITY CALIBRATION</span>
              <strong>
                {activeTickerMetric
                  ? `${Math.round(activeTickerMetric.i_p * 100)}%`
                  : "Calibrating"}
              </strong>
              <p>
                {activeTickerMetric
                  ? `Bull ${activeTickerMetric.boardroom_prob.bull}% · neutral ${activeTickerMetric.boardroom_prob.neutral}% · bear ${activeTickerMetric.boardroom_prob.bear}%`
                  : "Outcome weights update after the next completed scan."}
              </p>
            </article>
          </div>
          <div className="deep-dive-lower">
            <div className="deep-dive-regime">
              <span className="card-index">BOARDROOM OUTCOME MODEL</span>
              {activeTickerMetric ? (
                <>
                  <div
                    className="deep-dive-prob-bar"
                    role="img"
                    aria-label={`Bull ${activeTickerMetric.boardroom_prob.bull} percent, neutral ${activeTickerMetric.boardroom_prob.neutral} percent, bear ${activeTickerMetric.boardroom_prob.bear} percent`}
                  >
                    <i style={{ width: `${activeTickerMetric.boardroom_prob.bull}%` }} />
                    <i style={{ width: `${activeTickerMetric.boardroom_prob.neutral}%` }} />
                    <i style={{ width: `${activeTickerMetric.boardroom_prob.bear}%` }} />
                  </div>
                  <div className="regime-values">
                    <span>
                      BULL <strong>{activeTickerMetric.boardroom_prob.bull}%</strong>
                    </span>
                    <span>
                      NEUTRAL <strong>{activeTickerMetric.boardroom_prob.neutral}%</strong>
                    </span>
                    <span>
                      BEAR <strong>{activeTickerMetric.boardroom_prob.bear}%</strong>
                    </span>
                  </div>
                </>
              ) : (
                <p>Outcome model populates after the next completed scan.</p>
              )}
            </div>
            <div className="deep-dive-headlines">
              <span className="card-index">LATEST PUBLIC CATALYSTS</span>
              {activeTickerMetric?.latest_headlines.length ? (
                activeTickerMetric.latest_headlines.slice(0, 3).map((headline) => (
                  <a
                    key={`${headline.canonical_url}-${headline.published_at_utc}`}
                    href={headline.canonical_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>{headline.publisher}</span>
                    <strong>{headline.title}</strong>
                    <time dateTime={headline.published_at_utc}>
                      {formatEasternTime(headline.published_at_utc)}
                    </time>
                  </a>
                ))
              ) : (
                <p>
                  {latestHeadline
                    ? latestHeadline.title
                    : completePublicCoverage
                      ? "No public catalysts detected in the latest covered window."
                      : "Scanning public feeds for the latest catalyst."}
                </p>
              )}
            </div>
          </div>
        </section>
        <div className="terminal-disclaimer" id="methodology">
          Market data is informational, not investment advice. Synthetic quotes and historical demo
          series are explicitly labeled. Unsupported feeds are shown as unavailable, never presented
          as observed signals.
        </div>

        {selected && (
          <ChartDialog
            ticker={selected}
            quote={quoteByTicker.get(selected)}
            metric={metricByTicker.get(selected)}
            range={range}
            setRange={setRange}
            onNavigate={(direction) => {
              setSelected((currentTicker) => {
                if (!currentTicker) return currentTicker;
                const currentIndex = NEUROQUANT_100_UNIVERSE.indexOf(currentTicker);
                const nextIndex = (currentIndex + direction + NEUROQUANT_100_UNIVERSE.length) % NEUROQUANT_100_UNIVERSE.length;
                return NEUROQUANT_100_UNIVERSE[nextIndex] ?? currentTicker;
              });
            }}
            onClose={closeChart}
          />
        )}
      </section>
    </>
  );
}

function ChartDialog({
  ticker,
  quote,
  metric,
  range,
  setRange,
  onNavigate,
  onClose,
}: {
  ticker: UniverseTicker;
  quote: LiveQuote | undefined;
  metric: StockCycleMetric | undefined;
  range: RangeKey;
  setRange: (range: RangeKey) => void;
  onNavigate: (direction: -1 | 1) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const chartGlassRef = useLiquidGlass<HTMLElement>();
  const [chartType, setChartType] = useState<"line" | "candles">("line");
  const [showVolume, setShowVolume] = useState(true);
  const [show50, setShow50] = useState(false);
  const [show200, setShow200] = useState(false);
  const [metricMode, setMetricMode] = useState(false);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const history = useQuery({
    queryKey: ["neuroquant", "history", ticker, range],
    queryFn: async (): Promise<HistoryResponse> => {
      const response = await fetch(
        `/api/prices/history?ticker=${encodeURIComponent(ticker)}&range=${encodeURIComponent(range)}`,
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("Historical prices are unavailable");
      return response.json() as Promise<HistoryResponse>;
    },
    enabled: true,
    staleTime: 60_000,
    retry: 1,
  });
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  const points = history.data?.points ?? [];
  const chartLine = points.length > 1 ? historyPath(points) : quote ? quotePath(quote) : "";
  const chartSource =
    points.length > 1
      ? (history.data?.source ?? "simulated")
      : quote?.source === "yahoo"
        ? "yahoo"
        : "simulated";
  const chartCaption =
    points.length > 1
      ? `${itemLabel(range)} historical prices · ${chartSource === "yahoo" ? "Yahoo Finance" : "simulated fallback"}`
      : quote?.source === "yahoo"
        ? "Live quote · no history for this range"
        : "Simulated quote · history unavailable";
  const last = points.at(-1)?.close ?? quote?.price ?? 0;
  const first = points[0]?.close ?? quote?.prev_close ?? last;
  const change = first ? ((last - first) / first) * 100 : 0;
  const chartTitleId = `chart-title-${ticker.toLowerCase()}`;
  const low = points.length ? Math.min(...points.map((point) => point.low)) : 0;
  const high = points.length ? Math.max(...points.map((point) => point.high)) : 1;
  const span = high - low || Math.max(0.01, high * 0.005);
  const y = (value: number) => 18 + (1 - (value - low) / span) * 118;
  const x = (index: number) => (index / Math.max(1, points.length - 1)) * 1000;
  const maxVolume = Math.max(1, ...points.map((point) => point.volume));
  const ma50 = movingAverage(points.map((point) => point.close), 50);
  const ma200 = movingAverage(points.map((point) => point.close), 200);
  const hoveredPoint = points[hoverIndex ?? points.length - 1];

  return (
    <div
      className="chart-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={chartGlassRef}
        className="chart-dialog liquid-glass liquid-glass--modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={chartTitleId}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <header className="chart-dialog-head">
          <div>
            <span className="card-index chart-source-line">
              PRICE HISTORY /{" "}
              {points.length > 1 && chartSource === "yahoo"
                ? "YAHOO FINANCE"
                : points.length > 1
                  ? "SIMULATED SERIES"
                  : quote?.source === "yahoo"
                  ? "PROVIDER QUOTE"
                  : "DEMO DATA"}
            </span>
            <h2 id={chartTitleId}>
              {ticker} <span>· {TICKER_NAMES[ticker]}</span>
            </h2>
          </div>
          <div className="chart-dialog-actions">
            <button className="chart-stepper" onClick={() => onNavigate(-1)} aria-label="Previous stock">‹</button>
            <button className="chart-stepper" onClick={() => onNavigate(1)} aria-label="Next stock">›</button>
            <button ref={closeRef} className="chart-close" onClick={onClose} aria-label="Close chart">×</button>
          </div>
        </header>
        <div className="chart-summary">
          <strong>
            {money.format(last)}
            <small>LAST PRICE</small>
          </strong>
          <span className={change >= 0 ? "positive-cell" : "negative-cell"}>
            <small>{itemLabel(range)} RETURN</small>
            {change >= 0 ? "+" : ""}{number.format(change)}%
          </span>
          {metric && (
            <span className="chart-score">
              Vₑ {number.format(metric.v_e)}σ · IFS {metric.ifs}
            </span>
          )}
        </div>
        <div className="chart-ranges" aria-label="Chart range">
          {ranges.map((item) => (
            <button
              key={item.key}
              className={range === item.key ? "active" : ""}
              aria-pressed={range === item.key}
              onClick={() => setRange(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="chart-tools" aria-label="Chart display controls">
          <button className={!metricMode ? "active" : ""} onClick={() => setMetricMode(false)}>Price</button>
          <button className={metricMode ? "active" : ""} onClick={() => setMetricMode(true)}>IFS / Z</button>
          <button className={chartType === "line" ? "active" : ""} onClick={() => setChartType("line")}>Line</button>
          <button className={chartType === "candles" ? "active" : ""} onClick={() => setChartType("candles")}>Candles</button>
          <label><input type="checkbox" checked={showVolume} onChange={(event) => setShowVolume(event.target.checked)} /> Volume</label>
          <label><input type="checkbox" checked={show50} onChange={(event) => setShow50(event.target.checked)} /> 50 DMA</label>
          <label><input type="checkbox" checked={show200} onChange={(event) => setShow200(event.target.checked)} /> 200 DMA</label>
        </div>
        {metricMode && metric && (
          <div className="chart-metric-strip">
            <span>IFS <strong>{metric.ifs.toFixed(2)}</strong></span>
            <span>Z-SCORE <strong>{number.format(metric.sigma)}</strong></span>
            <span>Vₑ <strong>{number.format(metric.v_e)}σ</strong></span>
            <span>NEWS / 10M <strong>{metric.news_count_10m}</strong></span>
          </div>
        )}
        <div className="chart-plot-heading">
          <span>PRICE ACTION <small>OHLCV</small></span>
          <span className={`chart-feed-pill ${chartSource === "yahoo" ? "is-live" : "is-demo"}`}>
            <i /> {chartSource === "yahoo" ? "LIVE MARKET DATA" : "SIMULATED HISTORY"}
          </span>
        </div>
        <div className="chart-plot" aria-busy={history.isFetching}>
          {!metricMode && chartLine ? (
            <svg
              viewBox="0 0 1000 190"
              role="img"
              aria-label={`${chartSource === "yahoo" ? "Historical" : "Demo"} ${itemLabel(range)} price chart for ${ticker}`}
              preserveAspectRatio="none"
              onPointerMove={(event) => {
                if (points.length < 2) return;
                const rect = event.currentTarget.getBoundingClientRect();
                const index = Math.round(((event.clientX - rect.left) / rect.width) * (points.length - 1));
                setHoverIndex(Math.max(0, Math.min(points.length - 1, index)));
              }}
              onPointerLeave={() => setHoverIndex(null)}
            >
              <defs>
                <linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="var(--lime)" stopOpacity=".23" />
                  <stop offset="1" stopColor="var(--lime)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {showVolume && points.map((point, index) => <rect key={`v-${point.time}`} x={x(index) - Math.max(1, 300 / points.length) / 2} y={186 - (point.volume / maxVolume) * 34} width={Math.max(1, 300 / points.length)} height={(point.volume / maxVolume) * 34} fill="rgba(204,255,0,.18)" />)}
              {points.length > 1 && chartType === "line" && <>
                <path d={`M ${chartLine.split(" ").join(" L ")} L 1000 148 L 0 148 Z`} fill="url(#chart-fill)" />
                <polyline points={chartLine} fill="none" stroke="var(--lime)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              </>}
              {points.length < 2 && chartType === "line" && <polyline points={chartLine} fill="none" stroke="var(--lime)" strokeWidth="3" vectorEffect="non-scaling-stroke" />}
              {chartType === "candles" && points.map((point, index) => {
                const rising = point.close >= point.open;
                const bodyTop = Math.min(y(point.open), y(point.close));
                const bodyHeight = Math.max(1.5, Math.abs(y(point.open) - y(point.close)));
                return <g key={`c-${point.time}`} className={rising ? "candle-up" : "candle-down"}>
                  <line x1={x(index)} x2={x(index)} y1={y(point.high)} y2={y(point.low)} />
                  <rect x={x(index) - Math.max(1, 260 / points.length) / 2} y={bodyTop} width={Math.max(1, 260 / points.length)} height={bodyHeight} />
                </g>;
              })}
              {show50 && ma50.some(Number.isFinite) && <polyline points={ma50.map((value, index) => Number.isFinite(value) ? `${x(index)},${y(value)}` : "").filter(Boolean).join(" ")} fill="none" stroke="#10b981" strokeWidth="2" />}
              {show200 && ma200.some(Number.isFinite) && <polyline points={ma200.map((value, index) => Number.isFinite(value) ? `${x(index)},${y(value)}` : "").filter(Boolean).join(" ")} fill="none" stroke="#60a5fa" strokeWidth="2" />}
              {hoverIndex !== null && points.length > 1 && <line x1={x(hoverIndex)} x2={x(hoverIndex)} y1="8" y2="188" stroke="rgba(255,255,255,.65)" strokeDasharray="4 4" />}
            </svg>
          ) : (
            <div className="chart-empty">
              {metricMode
                ? metric ? "Cycle metrics are shown above. Historical metric series is not available." : "Metric series appears after the next completed scan."
                : history.isLoading ? "Loading selected range…" : "No historical prices for this range."}
            </div>
          )}
          {!metricMode && hoveredPoint && (
            <div className="chart-hover-tooltip" aria-live="polite">
              <span>{new Date(hoveredPoint.time * (hoveredPoint.time < 1e12 ? 1000 : 1)).toLocaleString("en-US", { timeZone: "UTC" })} UTC</span>
              <span>O {money.format(hoveredPoint.open)} · H {money.format(hoveredPoint.high)} · L {money.format(hoveredPoint.low)} · C {money.format(hoveredPoint.close)}</span>
              <span>
                VOL {hoveredPoint.volume ? number.format(hoveredPoint.volume) : "—"}
                {Number.isFinite(ma50[hoverIndex ?? points.length - 1])
                  ? ` · 50 DMA ${money.format(ma50[hoverIndex ?? points.length - 1] ?? 0)}`
                  : ""}
                {Number.isFinite(ma200[hoverIndex ?? points.length - 1])
                  ? ` · 200 DMA ${money.format(ma200[hoverIndex ?? points.length - 1] ?? 0)}`
                  : ""}
              </span>
            </div>
          )}
        </div>
        {points.length > 1 && (
          <div className="chart-time-scale" aria-hidden="true">
            <span>{new Date((points[0]?.time ?? 0) * ((points[0]?.time ?? 0) < 1e12 ? 1000 : 1)).toLocaleDateString("en-US", { timeZone: "UTC" })}</span>
            <span>{new Date((points[Math.floor(points.length / 2)]?.time ?? 0) * ((points[Math.floor(points.length / 2)]?.time ?? 0) < 1e12 ? 1000 : 1)).toLocaleDateString("en-US", { timeZone: "UTC" })}</span>
            <span>{new Date((points.at(-1)?.time ?? 0) * ((points.at(-1)?.time ?? 0) < 1e12 ? 1000 : 1)).toLocaleDateString("en-US", { timeZone: "UTC" })}</span>
          </div>
        )}
        <div className="chart-footer">
          <span>{chartCaption}</span>
          <span>
            {points.length
              ? `${points.length} data points`
              : `${quote?.spark.length ?? 0} intraday points`}
          </span>
        </div>
        {history.isError && (
          <p className="chart-error" role="status">
            Historical data could not be loaded. The live quote remains available; it does not
            represent the selected period.
          </p>
        )}
      </section>
    </div>
  );
}

function itemLabel(range: RangeKey) {
  return ranges.find((item) => item.key === range)?.label ?? range;
}

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useLiquidGlass } from "@/hooks/useLiquidGlass";
import { TELEMETRY_THRESHOLDS } from "@/lib/telemetry-config";
import { formatEasternTime } from "@/lib/format-time";
import { NeuroQuantMark } from "@/components/neuroquant-mark";
import { NEUROQUANT_100_UNIVERSE, TICKER_NAMES, type UniverseTicker } from "@/lib/universe";
import type { CycleSnapshot, LivePricesResponse, StockCycleMetric } from "@/lib/market";

type HeroRange = "1w" | "1d" | "1mo" | "1y";
type HistoryPoint = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};
type HistoryResponse = {
  points: HistoryPoint[];
  source: "yahoo" | "simulated";
  updated_at: string;
};
type FundamentalsResponse = {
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

type Props = {
  ticker: UniverseTicker;
  onSelectTicker: (ticker: UniverseTicker) => void;
  onOpenChart: (trigger: HTMLButtonElement) => void;
  prices: LivePricesResponse | undefined;
  telemetry: CycleSnapshot | undefined;
  paused: boolean;
};

const heroRanges: { key: HeroRange; label: string; note: string }[] = [
  { key: "1y", label: "1Y", note: "one year" },
  { key: "1mo", label: "1M", note: "one month" },
  { key: "1w", label: "1W", note: "one week" },
  { key: "1d", label: "1D", note: "one day" },
];
const universeTickers: ReadonlySet<string> = new Set(NEUROQUANT_100_UNIVERSE);

function isUniverseTicker(value: string): value is UniverseTicker {
  return universeTickers.has(value);
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function selectedMetric(snapshot: CycleSnapshot | undefined, ticker: UniverseTicker) {
  return snapshot?.stocks.find((stock) => stock.ticker === ticker);
}

function chartPointsPath(values: number[], width: number, height: number, top = 12, bottom = 12) {
  if (values.length < 2) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || Math.max(0.01, max * 0.005);
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = top + (1 - (value - min) / span) * (height - top - bottom);
      return `${index ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function movingAverage(values: number[], windowSize: number) {
  return values.map((_, index) => {
    const start = Math.max(0, index - windowSize + 1);
    const window = values.slice(start, index + 1);
    return window.length === windowSize
      ? window.reduce((sum, value) => sum + value, 0) / windowSize
      : Number.NaN;
  });
}

export function LiveHeroTerminal({
  ticker,
  onSelectTicker,
  onOpenChart,
  prices,
  telemetry,
  paused,
}: Props) {
  const [range, setRange] = useState<HeroRange>("1d");
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [chartType, setChartType] = useState<"line" | "candles">("candles");
  const [showVolume, setShowVolume] = useState(true);
  const [show50, setShow50] = useState(false);
  const [show200, setShow200] = useState(false);
  const [showFundamentals, setShowFundamentals] = useState(false);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const carouselRef = useRef<HTMLIFrameElement>(null);
  const chartCardRef = useLiquidGlass<HTMLElement>();
  const signalCardRef = useLiquidGlass<HTMLElement>();

  useEffect(() => {
    const frame = carouselRef.current?.contentWindow;
    frame?.postMessage({ type: "neuroquant:set-symbol", ticker }, window.location.origin);
  }, [ticker]);

  useEffect(() => {
    carouselRef.current?.contentWindow?.postMessage(
      { type: "neuroquant:set-range", range },
      window.location.origin,
    );
  }, [range]);

  useEffect(() => {
    const cueCarousel = () => {
      carouselRef.current?.contentWindow?.postMessage({ type: "neuroquant:entry-cue" }, window.location.origin);
    };
    window.addEventListener("neuroquant:entry-cue", cueCarousel);
    return () => window.removeEventListener("neuroquant:entry-cue", cueCarousel);
  }, []);

  useEffect(() => {
    const handleCarouselMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || !event.data) return;
      if (event.data.type === "neuroquant:carousel-symbol") {
        const value = event.data.ticker;
        if (typeof value === "string" && isUniverseTicker(value)) onSelectTicker(value);
      }
      if (
        event.data.type === "neuroquant:carousel-range" &&
        (event.data.range === "1y" || event.data.range === "1mo" || event.data.range === "1w" || event.data.range === "1d")
      ) {
        setRange(event.data.range);
        setHoverIndex(null);
      }
    };
    window.addEventListener("message", handleCarouselMessage);
    return () => window.removeEventListener("message", handleCarouselMessage);
  }, [onSelectTicker]);
  const radarCardRef = useLiquidGlass<HTMLElement>();
  const macroCardRef = useLiquidGlass<HTMLElement>();
  const dialogCloseRef = useRef<HTMLButtonElement>(null);
  const quote = prices?.quotes.find((item) => item.ticker === ticker);
  const metric = selectedMetric(telemetry, ticker);
  const history = useQuery({
    queryKey: ["neuroquant", "hero-history", ticker, range],
    queryFn: async (): Promise<HistoryResponse> => {
      const response = await fetch(
        `/api/prices/history?ticker=${encodeURIComponent(ticker)}&range=${encodeURIComponent(range)}`,
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("Historical price feed is unavailable");
      return response.json() as Promise<HistoryResponse>;
    },
    staleTime: 30_000,
    retry: 1,
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setPickerOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const normalizedSearch = search.trim().toLowerCase();
  const matches = useMemo(
    () =>
      NEUROQUANT_100_UNIVERSE.filter(
        (symbol) =>
          !normalizedSearch ||
          symbol.toLowerCase().includes(normalizedSearch) ||
          TICKER_NAMES[symbol].toLowerCase().includes(normalizedSearch),
      ),
    [normalizedSearch],
  );

  const points = useMemo(() => {
    return history.data?.points ?? [];
  }, [history.data?.points]);
  const closes = points.map((point) => point.close);
  const high = points.length ? Math.max(...points.map((point) => point.high)) : (quote?.price ?? 0);
  const low = points.length ? Math.min(...points.map((point) => point.low)) : (quote?.price ?? 0);
  const latest = points.at(-1)?.close ?? quote?.price ?? 0;
  const first = points[0]?.close ?? quote?.prev_close ?? latest;
  const windowChange = first ? ((latest - first) / first) * 100 : 0;
  const average50 = movingAverage(closes, 50);
  const average200 = movingAverage(closes, 200);
  const volumeMax = Math.max(1, ...points.map((point) => point.volume));
  const source = history.data?.source;
  const selectedPoint =
    hoverIndex === null ? points.at(-1) : points[Math.min(hoverIndex, points.length - 1)];
  const metricTime = telemetry?.cycle_at
    ? formatEasternTime(telemetry.cycle_at, true)
    : "Scanning";
  const pricePath = chartPointsPath(closes, 1000, 210, 12, 12);
  const minPrice = points.length ? Math.min(...points.map((point) => point.low)) : 0;
  const maxPrice = points.length ? Math.max(...points.map((point) => point.high)) : 1;
  const priceSpan = maxPrice - minPrice || Math.max(0.01, maxPrice * 0.005);
  const candleX = (index: number) => (points.length > 1 ? (index / (points.length - 1)) * 1000 : 0);
  const candleY = (value: number) => 12 + (1 - (value - minPrice) / priceSpan) * 186;
  const priority = (telemetry?.stocks ?? [])
    .filter((stock) => stock.bucket === "UNUSUAL" || stock.zero_news_anomaly || stock.v_e >= TELEMETRY_THRESHOLDS.veAnomaly || stock.ifs >= TELEMETRY_THRESHOLDS.ifsAnomaly)
    .sort((a, b) => Number(b.zero_news_anomaly) - Number(a.zero_news_anomaly) || b.v_e - a.v_e || b.ifs - a.ifs)
    .slice(0, 4);
  const coverageReady = Boolean(
    telemetry?.coverage_complete && prices && prices.source !== "simulated",
  );
  const chartLoading = history.isFetching && !history.data;
  const inputMatches = pickerOpen && matches.length > 0;

  return (
    <section className="hero-live" id="home" aria-labelledby="hero-live-title">
      <svg className="hero-orbit" viewBox="0 0 800 800" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="hero-orbit-gradient" x1="0" x2="1">
            <stop offset="0" stopColor="#8b7bff" />
            <stop offset=".5" stopColor="#2de2c0" />
            <stop offset="1" stopColor="#b6f23a" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="url(#hero-orbit-gradient)" strokeWidth="1.1">
          <ellipse cx="400" cy="400" rx="380" ry="130" opacity=".55" />
          <ellipse cx="400" cy="400" rx="300" ry="100" opacity=".4" transform="rotate(24 400 400)" />
          <ellipse cx="400" cy="400" rx="220" ry="74" opacity=".35" transform="rotate(-32 400 400)" />
        </g>
        <circle className="orbit-dot" r="3.5" fill="#b6f23a">
          <animateMotion dur="16s" repeatCount="indefinite" path="M20,400 a380,130 0 1,0 760,0 a380,130 0 1,0 -760,0" />
        </circle>
        <circle className="orbit-dot" r="2.5" fill="#2de2c0">
          <animateMotion dur="11s" repeatCount="indefinite" path="M100,400 a300,100 0 1,1 600,0 a300,100 0 1,1 -600,0" />
        </circle>
      </svg>
      <div className="hero-live-heading">
        <div>
          <span className="live-kicker">
            <NeuroQuantMark className="hero-kicker-mark" />
            <span>NEUROQUANT · ADAPTIVE MARKET INTELLIGENCE</span>
          </span>
          <h1 id="hero-live-title">
            Read the market
            <br />
            <em>beneath the move.</em>
          </h1>
          <p>
            Price action, cycle telemetry, and public catalysts across the covered 100-stock
            universe.
          </p>
        </div>
        <div className="hero-live-badges" aria-live="polite">
          <span
            className={prices?.dataMode === "LIVE" ? "source-badge live" : "source-badge demo"}
          >
            <i />{" "}
            {prices?.dataMode === "SIMULATED_SANDBOX" ? "SANDBOX DATA" : prices?.dataMode === "LAST_CLOSE" ? "LAST CLOSE" : prices?.dataMode === "LIVE" ? "LIVE QUOTES" : prices?.dataMode === "DELAYED" ? "DELAYED DATA" : "CONNECTING"}
          </span>
          <span className="market-status">
            <i /> {prices?.market_status ?? "CONNECTING"}
          </span>
        </div>
      </div>

      <div className="hero-live-grid">
        <section ref={chartCardRef} className="hero-chart-card liquid-glass liquid-glass--hover" aria-labelledby="hero-chart-title">
          <div className="hero-chart-head">
            <div className="hero-ticker-picker">
              <label className="sr-only" htmlFor="hero-ticker-search">
                Search the 100-stock universe
              </label>
              <div className="hero-search-capsule">
                <Search className="hero-search-icon" size={16} strokeWidth={1.8} aria-hidden="true" />
                <input
                  ref={inputRef}
                  id="hero-ticker-search"
                  value={search}
                  onFocus={() => setPickerOpen(true)}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPickerOpen(true);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setPickerOpen(false);
                    if (event.key === "Enter" && matches[0]) {
                      onSelectTicker(matches[0]);
                      setSearch("");
                      setPickerOpen(false);
                    }
                  }}
                  placeholder="Search 100 stocks..."
                  role="combobox"
                  aria-expanded={inputMatches}
                  aria-controls="hero-ticker-options"
                  aria-autocomplete="list"
                  autoComplete="off"
                />
                <kbd className="hero-search-shortcut"><span>⌘</span> K</kbd>
              </div>
              {inputMatches && (
                <div className="hero-ticker-menu liquid-glass-menu">
                  <div className="hero-ticker-menu-heading" aria-hidden="true">
                    <span>{matches.length} STOCKS</span>
                    <span>SCROLL TO BROWSE</span>
                  </div>
                  <div
                    className="hero-ticker-options"
                    id="hero-ticker-options"
                    role="listbox"
                    aria-label={`${matches.length} matching stocks`}
                  >
                    {matches.map((symbol) => {
                      const matchQuote = prices?.quotes.find((item) => item.ticker === symbol);
                      const matchMetric = selectedMetric(telemetry, symbol);
                      const status = matchMetric?.zero_news_anomaly
                        ? "bucket-one"
                        : Math.abs(matchQuote?.change_pct ?? 0) >= 1
                          ? "moderate"
                          : "stagnant";
                      return (
                        <button
                          key={symbol}
                          role="option"
                          aria-selected={symbol === ticker}
                          onClick={() => {
                            onSelectTicker(symbol);
                            setSearch("");
                            setPickerOpen(false);
                          }}
                        >
                          <i className={`hero-picker-status ${status}`} />
                          <strong>{symbol}</strong>
                          <span>{TICKER_NAMES[symbol]}</span>
                          <small>
                            {matchQuote ? currency.format(matchQuote.price) : "—"} · {matchQuote ? `${matchQuote.change_pct >= 0 ? "+" : ""}${decimal.format(matchQuote.change_pct)}%` : "—"}
                          </small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <span className="hero-market-chip">
              <i /> {prices?.market_status ?? "CONNECTING"}
            </span>
          </div>

          <div className="hero-quote-row">
            <div>
              <span className="hero-company">
                {ticker} <span>· {TICKER_NAMES[ticker]}</span>
              </span>
              <h2 id="hero-chart-title">{quote ? currency.format(quote.price) : "—"}</h2>
              <span
                className={quote && quote.change_pct >= 0 ? "hero-change up" : "hero-change down"}
              >
                {quote
                  ? `${quote.change_pct >= 0 ? "+" : ""}${decimal.format(quote.change_pct)}%`
                  : "Price feed offline"}
                <small> INTRADAY</small>
              </span>
            </div>
            <div className="hero-quote-meta">
              <span>HIGH / LOW</span>
              <strong>
                {currency.format(high)} <small>/</small> {currency.format(low)}
              </strong>
              <span>BID / ASK</span>
              <strong>
                {quote
                  ? `${currency.format(quote.bid)} / ${currency.format(quote.ask)}`
                  : "Quote syncing"}
              </strong>
            </div>
          </div>

          <div className="hero-chart-tools">
            <div className="hero-range-list" role="group" aria-label="Chart interval">
              {heroRanges.map((item) => (
                <button
                  key={item.key}
                  className={range === item.key ? "active" : ""}
                  aria-pressed={range === item.key}
                  onClick={() => {
                    setRange(item.key);
                    setHoverIndex(null);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="hero-chart-actions">
              <button
                className={chartType === "line" ? "active" : ""}
                aria-pressed={chartType === "line"}
                onClick={() => setChartType("line")}
              >
                Line
              </button>
              <button
                className={chartType === "candles" ? "active" : ""}
                aria-pressed={chartType === "candles"}
                onClick={() => setChartType("candles")}
              >
                Candles
              </button>
              <label>
                <input
                  type="checkbox"
                  checked={showVolume}
                  onChange={(event) => setShowVolume(event.target.checked)}
                />{" "}
                Volume
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={show50}
                  onChange={(event) => setShow50(event.target.checked)}
                />{" "}
                50MA
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={show200}
                  onChange={(event) => setShow200(event.target.checked)}
                />{" "}
                200MA
              </label>
              <button
                className="expand-chart"
                onClick={(event) => onOpenChart(event.currentTarget)}
              >
                Open chart
              </button>
            </div>
          </div>

          <div className="hero-chart-plot hero-chart-plot--carousel" aria-label="Interactive simulated candle carousel">
            <iframe
              ref={carouselRef}
              title="NeuroQuant simulated candle carousel"
              src="/candle-carousel.html"
              onLoad={() => {
                const frame = carouselRef.current?.contentWindow;
                frame?.postMessage({ type: "neuroquant:set-symbol", ticker }, window.location.origin);
                frame?.postMessage({ type: "neuroquant:set-range", range }, window.location.origin);
              }}
            />
          </div>
          <div className="hero-chart-plot hero-chart-plot--fallback" aria-busy={chartLoading}>
            {points.length > 1 ? (
              <svg
                viewBox="0 0 1000 300"
                role="img"
                aria-label={`${source === "simulated" ? "Simulated demo" : "Live"} ${heroRanges.find((item) => item.key === range)?.note} price chart for ${ticker}`}
                preserveAspectRatio="none"
                onPointerMove={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const index = Math.round(
                    ((event.clientX - rect.left) / rect.width) * (points.length - 1),
                  );
                  setHoverIndex(Math.max(0, Math.min(points.length - 1, index)));
                }}
                onPointerLeave={() => setHoverIndex(null)}
              >
                <defs>
                  <linearGradient id="hero-chart-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#10b981" stopOpacity=".2" />
                    <stop offset=".55" stopColor="#10b981" stopOpacity=".06" />
                    <stop offset="1" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                  <radialGradient id="hero-chart-ambient">
                    <stop offset="0" stopColor="#0b8f78" stopOpacity=".18" />
                    <stop offset="1" stopColor="#0b8f78" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="1000" height="300" fill="url(#hero-chart-ambient)" />
                {[0, 1, 2, 3].map((row) => (
                  <line
                    key={row}
                    x1="0"
                    x2="1000"
                    y1={20 + row * 55}
                    y2={20 + row * 55}
                    className="hero-chart-gridline"
                  />
                ))}
                {[1, 2, 3, 4, 5, 6, 7, 8].map((column) => (
                  <line
                    key={`column-${column}`}
                    x1={column * 125}
                    x2={column * 125}
                    y1="10"
                    y2="294"
                    className="hero-chart-gridline hero-chart-gridline-vertical"
                  />
                ))}
                {showVolume &&
                  points.map((point, index) => {
                    const barHeight = Math.max(1, (point.volume / volumeMax) * 48);
                    return (
                      <rect
                        key={`${point.time}-${index}`}
                        x={candleX(index) - Math.max(1.5, (1000 / points.length) * 0.68) / 2}
                        y={291 - barHeight}
                        width={Math.max(1.5, (1000 / points.length) * 0.68)}
                        height={barHeight}
                        className={`hero-volume-bar ${point.close >= point.open ? "up" : "down"}`}
                      />
                    );
                  })}
                {chartType === "line" ? (
                  <>
                    <path d={`${pricePath} L1000,210 L0,210 Z`} fill="url(#hero-chart-fill)" />
                    <path d={pricePath} className="hero-price-line" />
                  </>
                ) : (
                  points.map((point, index) => {
                    const x = candleX(index);
                    const rising = point.close >= point.open;
                    const bodyTop = Math.min(candleY(point.open), candleY(point.close));
                    const bodyHeight = Math.max(
                      1.5,
                      Math.abs(candleY(point.open) - candleY(point.close)),
                    );
                    return (
                      <g
                        key={`${point.time}-${index}`}
                        className={rising ? "candle-up" : "candle-down"}
                      >
                        <line x1={x} x2={x} y1={candleY(point.high)} y2={candleY(point.low)} />
                        <rect
                          x={x - Math.max(2, (1000 / points.length) * 0.62) / 2}
                          y={bodyTop}
                          width={Math.max(2, (1000 / points.length) * 0.62)}
                          height={bodyHeight}
                        />
                      </g>
                    );
                  })
                )}
                {show50 && average50.some(Number.isFinite) && (
                  <path
                    d={chartPointsPathScaled(average50, minPrice, maxPrice)}
                    className="hero-ma-line ma-50"
                  />
                )}
                {show200 && average200.some(Number.isFinite) && (
                  <path
                    d={chartPointsPathScaled(average200, minPrice, maxPrice)}
                    className="hero-ma-line ma-200"
                  />
                )}
                {hoverIndex !== null && (
                  <line
                    x1={candleX(hoverIndex)}
                    x2={candleX(hoverIndex)}
                    y1="10"
                    y2="294"
                    className="hero-crosshair"
                  />
                )}
              </svg>
            ) : (
              <div className="hero-chart-empty" role="status">
                {chartLoading
                  ? "Loading price history…"
                  : "Price history is unavailable. Try another interval."}
              </div>
            )}
            {selectedPoint && (
              <div className="hero-chart-tooltip" aria-live="polite">
                <span>
                  {new Date(
                    selectedPoint.time * (selectedPoint.time < 1e12 ? 1000 : 1),
                  ).toLocaleString("en-US", { timeZone: "UTC" })}
                </span>
                <strong>
                  O {currency.format(selectedPoint.open)} · H {currency.format(selectedPoint.high)}{" "}
                  · L {currency.format(selectedPoint.low)} · C{" "}
                  {currency.format(selectedPoint.close)}
                </strong>
                <span>
                  Vol {selectedPoint.volume ? decimal.format(selectedPoint.volume) : "—"}
                </span>
              </div>
            )}
          </div>
          <div className="hero-chart-footer">
            <span className="source-note demo">SIMULATED CANDLE CAROUSEL · FORECAST IS ILLUSTRATIVE</span>
            <span>Drag, scroll, or use arrow keys to explore</span>
          </div>
          {history.isError && (
            <p className="hero-feed-note" role="status">
              Historical feed offline. A labeled simulated series will appear when available.
            </p>
          )}
        </section>

        <aside className="hero-insight-column">
          <section ref={signalCardRef} className="hero-signal-card liquid-glass liquid-glass--hover" aria-labelledby="hero-signal-title" id="anomalies">
            <div className="hero-card-title">
              <span>SECTION 01 / SIGNAL TELEMETRY</span>
              <span className={coverageReady ? "coverage-badge live" : "coverage-badge"}>
                {coverageReady ? "LIVE SNAPSHOT" : "CALIBRATING"}
              </span>
            </div>
            <h3 id="hero-signal-title">
              {ticker} <span>· {TICKER_NAMES[ticker]}</span>
            </h3>
            <p className="hero-card-copy">
              Tracking price momentum, flow pressure, and public catalysts.
            </p>
            {metric ? (
              <>
                <div className="hero-signal-grid">
                  <div>
                    <span>VOLATILITY EXPECTANCY</span>
                    <strong>{decimal.format(metric.v_e)}σ</strong>
                  </div>
                  <div>
                    <span>ZSCORE</span>
                    <strong>{decimal.format(metric.sigma)}</strong>
                  </div>
                  <div>
                    <span>INFORMED FLOW</span>
                    <strong>{metric.ifs.toFixed(2)}</strong>
                  </div>
                  <div>
                    <span>EPSILON</span>
                    <strong>{decimal.format(metric.epsilon)}</strong>
                  </div>
                  <div>
                    <span>MODEL CONFIDENCE</span>
                    <strong>{(metric.i_p * 100).toFixed(0)}%</strong>
                  </div>
                  <div>
                    <span>PUBLIC CATALYSTS · 4H</span>
                    <strong>{metric.news_count_4h}</strong>
                  </div>
                </div>
                <div className={`hero-causal-status status-${(metric.causal_status ?? "BASELINE").toLowerCase()}`} role="status">
                  <span>{(metric.causal_status ?? "BASELINE").replaceAll("_", " ")}</span>
                  {metric.causal_status === "DARK_HORSE_NO_MATCH" && <small>No matched catalysts in the last 4 hours.</small>}
                </div>
                {metric.latest_headlines.length > 0 && <div className="hero-matched-headlines">
                  <span>MATCHED HEADLINES &amp; POLICIES</span>
                  {metric.latest_headlines.slice(0, 3).map(item => <a key={`${item.url}-${item.timestamp_utc}`} href={item.url} target="_blank" rel="noopener noreferrer"><b>{item.publisher ?? item.channel.toUpperCase()}</b><span>{item.headline}</span></a>)}
                </div>}
                <div className="hero-boardroom">
                  <div className="hero-boardroom-head">
                    <span>GAME-THEORY OUTLOOK</span>
                    <span>Cycle {metricTime}</span>
                  </div>
                  <div
                    className="hero-boardroom-bar"
                    role="img"
                    aria-label={`Bull ${metric.boardroom_prob.bull} percent, neutral ${metric.boardroom_prob.neutral} percent, bear ${metric.boardroom_prob.bear} percent`}
                  >
                    <i style={{ width: `${metric.boardroom_prob.bull}%` }} />
                    <i style={{ width: `${metric.boardroom_prob.neutral}%` }} />
                    <i style={{ width: `${metric.boardroom_prob.bear}%` }} />
                  </div>
                  <div className="hero-boardroom-labels">
                    <span>BULL {metric.boardroom_prob.bull}%</span>
                    <span>NEUTRAL {metric.boardroom_prob.neutral}%</span>
                    <span>BEAR {metric.boardroom_prob.bear}%</span>
                  </div>
                </div>
                <div className="hero-coverage-foot">
                  Channels {metric.channels.length} · News {metric.news_count_10m} / 10m ·{" "}
                  {telemetry?.stocks_scanned ?? 0}/100 scanned
                </div>
              </>
            ) : (
              <p className="hero-no-telemetry">
                Calibrating against the latest market cycle. Live prices are shown above.
              </p>
            )}
            <button className="hero-fundamentals-button" onClick={() => setShowFundamentals(true)}>
              Fundamentals &amp; company profile <span>↗</span>
            </button>
          </section>

          <section ref={radarCardRef} className="hero-priority-card liquid-glass liquid-glass--hover" aria-labelledby="hero-priority-title">
            <div className="hero-card-title">
              <span>PRIORITY RADAR</span>
              <span>{coverageReady ? `${priority.length} ALERTS` : "MONITORING 100 ASSETS"}</span>
            </div>
            <h3 id="hero-priority-title">High-priority alerts</h3>
            <p className="hero-card-copy">
              Flags threshold crossings without a clear public catalyst.
            </p>
            {priority.length ? (
              <div className="hero-priority-list">
                {priority.map((stock) => (
                  <button key={stock.ticker} onClick={() => onSelectTicker(stock.ticker)}>
                    <span className="priority-symbol">{stock.ticker}</span>
                    <span>
                      {stock.zero_news_anomaly
                        ? "ZERO-CATALYST MOVE"
                        : stock.ifs >= TELEMETRY_THRESHOLDS.ifsAnomaly
                          ? "HIGH INFORMED FLOW"
                          : "VOLATILITY ALERT"}
                    </span>
                    <strong>{decimal.format(stock.v_e)}σ</strong>
                  </button>
                ))}
              </div>
            ) : (
              <p className="hero-no-telemetry">
                {coverageReady
                  ? "No high-conviction outliers right now."
                  : "Monitoring all 100 assets for threshold crossings."}
              </p>
            )}
            {metric?.latest_headlines?.length ? (
              <div className="hero-headlines">
                <span>RECENT CATALYSTS</span>
                {metric.latest_headlines.slice(0, 2).map((headline) => (
                  <a key={headline.url} href={headline.url} target="_blank" rel="noreferrer">
                    {headline.headline}
                    <small>
                      {headline.channel} · {formatEasternTime(headline.timestamp_utc)}
                    </small>
                  </a>
                ))}
              </div>
            ) : null}
          </section>
          <section ref={macroCardRef} className="hero-macro-card liquid-glass liquid-glass--hover">
            <div className="hero-macro-head">
              <span>MACRO REGIME</span>
              <span className="hero-macro-status">
                {coverageReady ? "LIVE" : "MONITORING"}
              </span>
            </div>
            {telemetry?.coverage_complete ? (
              <>
                <strong>
                  {telemetry.price_source === "simulated"
                    ? "SIMULATED BASELINE"
                    : "MARKET SCAN COMPLETE"}
                </strong>
                <small>
                  Tracks liquidity and cross-stock dispersion · {telemetry.plugins_online}/
                  {telemetry.plugins_total} feeds · {telemetry.stocks_scanned} stocks
                </small>
              </>
            ) : (
              <>
                <strong>SCANNING MARKET BREADTH</strong>
                <small>
                  Tracks liquidity and cross-stock dispersion across the 100-stock universe.
                </small>
              </>
            )}
          </section>
        </aside>
      </div>
      <div className="hero-methodology-note" id="methodology">
        All analytics are informational, not investment advice. Public-catalyst zero counts are
        suppressed when any required feed or universe coverage is incomplete.
      </div>
      {showFundamentals && (
        <FundamentalsDialog
          ticker={ticker}
          onSelectTicker={onSelectTicker}
          onClose={() => setShowFundamentals(false)}
        />
      )}
    </section>
  );
}

function chartPointsPathScaled(values: number[], min: number, max: number) {
  const span = max - min || Math.max(0.01, max * 0.005);
  return values
    .map((value, index) => {
      if (!Number.isFinite(value)) return "";
      const x = (index / Math.max(1, values.length - 1)) * 1000;
      const y = 12 + (1 - (value - min) / span) * 186;
      return `${Number.isFinite(values[index - 1]) ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .filter(Boolean)
    .join(" ");
}

function FundamentalsDialog({
  ticker,
  onSelectTicker,
  onClose,
}: {
  ticker: UniverseTicker;
  onSelectTicker: (ticker: UniverseTicker) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState<string>(ticker);
  const [pickerOpen, setPickerOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogGlassRef = useLiquidGlass<HTMLElement>();
  const fundamentals = useQuery({
    queryKey: ["neuroquant", "fundamentals", ticker],
    queryFn: async (): Promise<FundamentalsResponse> => {
      const response = await fetch(`/api/fundamentals?ticker=${encodeURIComponent(ticker)}`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Company fundamentals are unavailable");
      return response.json() as Promise<FundamentalsResponse>;
    },
    staleTime: 86_400_000,
    gcTime: 86_400_000,
    retry: 1,
  });
  const normalized = search.trim().toLowerCase();
  const matches = NEUROQUANT_100_UNIVERSE.filter(
    (symbol) =>
      !normalized ||
      symbol.toLowerCase().includes(normalized) ||
      TICKER_NAMES[symbol].toLowerCase().includes(normalized),
  ).slice(0, 6);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  const data = fundamentals.data;
  const fields: [string, string][] = [
    ["Market cap", data?.market_cap == null ? "—" : currency.format(data.market_cap)],
    [
      "Current price",
      data?.current_price == null ? "—" : currency.format(data.current_price),
    ],
    [
      "52-week high",
      data?.high_52_week == null ? "—" : currency.format(data.high_52_week),
    ],
    ["52-week low", data?.low_52_week == null ? "—" : currency.format(data.low_52_week)],
    ["P/E ratio", data?.pe_ratio == null ? "—" : `${decimal.format(data.pe_ratio)}×`],
    ["Book value", data?.book_value == null ? "—" : currency.format(data.book_value)],
    [
      "Dividend yield",
      data?.dividend_yield == null ? "—" : `${decimal.format(data.dividend_yield)}%`,
    ],
    ["ROCE", data?.roce == null ? "—" : `${decimal.format(data.roce)}%`],
    ["ROE", data?.roe == null ? "—" : `${decimal.format(data.roe)}%`],
    ["Face value", data?.face_value == null ? "—" : currency.format(data.face_value)],
  ];

  return (
    <div
      className="fundamentals-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogGlassRef}
        className="fundamentals-dialog liquid-glass liquid-glass--modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fundamentals-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <header className="fundamentals-head">
          <div>
            <span className="card-index">COMPANY PROFILE / COVERAGE UNIVERSE</span>
            <h2 id="fundamentals-title">
              Fundamentals <span>· {ticker}</span>
            </h2>
          </div>
          <button
            ref={closeRef}
            className="chart-close"
            onClick={onClose}
            aria-label="Close fundamentals"
          >
            ×
          </button>
        </header>
        <div className="fundamentals-controls">
          <label htmlFor="fundamentals-search">Find another covered company</label>
          <input
            id="fundamentals-search"
            value={search}
            onFocus={() => setPickerOpen(true)}
            onChange={(event) => {
              setSearch(event.target.value);
              setPickerOpen(true);
            }}
            placeholder="Ticker or company name"
            autoComplete="off"
          />
          {pickerOpen && matches.length > 0 && (
            <div className="fundamentals-options" role="listbox" aria-label="Covered companies">
              {matches.map((symbol) => (
                <button
                  key={symbol}
                  role="option"
                  aria-selected={symbol === ticker}
                  onClick={() => {
                    onSelectTicker(symbol);
                    setSearch(symbol);
                    setPickerOpen(false);
                  }}
                >
                  {symbol}
                  <span>{TICKER_NAMES[symbol]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="fundamentals-source" role="status">
          <span className={data?.source === "yahoo" ? "source-badge live" : "source-badge demo"}>
            <i />{" "}
            {data?.source === "yahoo"
              ? "YAHOO FINANCE · CACHED 24H"
              : "DEMO FALLBACK · INDICATIVE ONLY"}
          </span>
          {data?.updated_at && (
            <small>Updated {new Date(data.updated_at).toLocaleString("en-US", { timeZone: "UTC" })} UTC</small>
          )}
        </div>
        {fundamentals.isLoading ? (
          <div className="fundamentals-loading" role="status">
            Syncing company profile…
          </div>
        ) : fundamentals.isError ? (
          <div className="fundamentals-loading" role="status">
            Company profile is offline. Live prices and signal data remain available separately.
          </div>
        ) : (
          <div className="fundamentals-grid">
            {fields.map(([label, value]) => (
              <div className="fundamentals-field" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        )}
        {data?.source === "demo-fallback" && (
          <p className="fundamentals-disclaimer">
            These deterministic fallback estimates are illustrative, not verified financials.
            Confirm figures against a primary filing before relying on them.
          </p>
        )}
      </section>
    </div>
  );
}

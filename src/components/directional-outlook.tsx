import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, Radio } from "lucide-react";
import { TICKER_NAMES, type UniverseTicker } from "@/lib/universe";
import { formatEasternTime } from "@/lib/format-time";

type HourlyTelemetry = {
  cycle: { cycle_ts: string; status: "running" | "complete" | "partial" | "failed"; data_mode: string } | null;
  snapshots: Array<{
    ticker: UniverseTicker;
    price: number;
    ve: number | null;
    ifs: number | null;
    payload: { metric?: { boardroom_prob?: { bull?: number; bear?: number }; change_pct?: number } };
  }>;
  buckets: Array<{ ticker: UniverseTicker; bucket: 1 | 2 | 3 }>;
};

async function fetchHourlyTelemetry(): Promise<HourlyTelemetry> {
  const response = await fetch("/api/telemetry/latest", { cache: "no-store" });
  if (!response.ok) throw new Error("Hourly telemetry is unavailable");
  return response.json() as Promise<HourlyTelemetry>;
}

function directionScore(row: HourlyTelemetry["snapshots"][number]) {
  const bull = Number(row.payload?.metric?.boardroom_prob?.bull ?? 0);
  const bear = Number(row.payload?.metric?.boardroom_prob?.bear ?? 0);
  return bull - bear;
}

export function DirectionalOutlook() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["hourly-telemetry-latest"],
    queryFn: fetchHourlyTelemetry,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    retry: 1,
  });

  const ranked = [...(data?.snapshots ?? [])].sort((a, b) => directionScore(b) - directionScore(a));
  const rises = ranked.filter(row => directionScore(row) > 0).slice(0, 5);
  const falls = [...ranked].reverse().filter(row => directionScore(row) < 0).slice(0, 5);
  const sandbox = data?.cycle?.data_mode === "simulated_sandbox";

  const rows = (items: typeof rises, direction: "rise" | "fall") => items.length ? items.map(row => {
    const change = Number(row.payload?.metric?.change_pct);
    const changeLabel = Number.isFinite(change) ? `${change >= 0 ? "+" : ""}${change.toFixed(2)}% 1H` : "1H unavailable";
    const basis = Number.isFinite(change) ? (direction === "rise" ? "positive momentum" : "negative momentum") : "directional signal";
    return (
      <li key={`${direction}-${row.ticker}`}>
        <span className="outlook-symbol">{row.ticker}<small>{TICKER_NAMES[row.ticker]}</small></span>
        <span className="outlook-price">${Number(row.price).toFixed(2)}</span>
        <span className="outlook-signals">{changeLabel}</span>
        <span className="outlook-signals">Vₑ {row.ve == null ? "unavailable" : Number(row.ve).toFixed(2)} · IFS {row.ifs == null ? "unavailable" : Number(row.ifs).toFixed(2)} · {basis}</span>
      </li>
    );
  }) : <li className="outlook-empty">No directional signal in the latest hourly scan.</li>;

  return (
    <section className="directional-outlook liquid-glass" aria-labelledby="directional-outlook-title">
      <header className="outlook-header">
        <div>
          <span className="card-index">HOURLY MODEL VIEW</span>
          <h2 id="directional-outlook-title">Directional Outlook</h2>
          <p>Signals grouped by directional momentum, volatility expectancy, and informed flow. Informational only.</p>
        </div>
        <div className="outlook-state">
          <span className={`outlook-mode ${sandbox ? "is-sandbox" : ""}`}><Radio size={13} /> {sandbox ? "SANDBOX DATA" : data?.cycle?.status?.toUpperCase() ?? "AWAITING SCAN"}</span>
          <small>{data?.cycle?.cycle_ts ? `CYCLE · ${formatEasternTime(data.cycle.cycle_ts)}` : "One-hour cycle"}</small>
        </div>
      </header>
      {isLoading ? <div className="outlook-message">Loading the latest hourly snapshot…</div> : null}
      {isError ? <div className="outlook-message">Hourly outlook will appear after Supabase telemetry is available.</div> : null}
      {!isLoading && !isError ? (
        <div className="outlook-columns">
          <article className="outlook-column outlook-rise">
            <h3><ArrowUpRight size={17} /> Expected to Rise <small>{rises.length}</small></h3>
            <ul>{rows(rises, "rise")}</ul>
          </article>
          <article className="outlook-column outlook-fall">
            <h3><ArrowDownRight size={17} /> Expected to Fall <small>{falls.length}</small></h3>
            <ul>{rows(falls, "fall")}</ul>
          </article>
        </div>
      ) : null}
    </section>
  );
}

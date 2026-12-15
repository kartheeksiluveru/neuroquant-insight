import { useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Activity, ArrowUpRight, Radio, RefreshCw, ShieldAlert, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CHANNELS, NEUROQUANT_UNIVERSE, visibleNews, zeroNewsAnomalies, type ChannelId, type NewsStream } from "@/lib/news";
import { newsQueryOptions } from "@/lib/news-query";
import { useLiquidGlass } from "@/hooks/useLiquidGlass";

function relativeTime(date: string, now: string) {
  const minutes = Math.max(0, Math.floor((Date.parse(now) - Date.parse(date)) / 60_000));
  return minutes < 1 ? "JUST NOW" : minutes < 60 ? `${minutes}M AGO` : `${Math.floor(minutes / 60)}H AGO`;
}
export function NewsWire({ initialData }: { initialData: NewsStream }) {
  const wireGlassRef = useLiquidGlass<HTMLDivElement>();
  const { data: raw, refetch, isFetching, isRefetchError } = useSuspenseQuery({
    ...newsQueryOptions,
    initialData,
    initialDataUpdatedAt: 0,
  });
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const updateNow = () => setNow(new Date().toISOString());
    updateNow();
    const interval = window.setInterval(updateNow, 60_000);
    return () => window.clearInterval(interval);
  }, []);
  const data = { ...raw, items: raw?.items ?? [], health: raw?.health ?? [], headline_coverage: raw?.headline_coverage ?? [], volatility: raw?.volatility ?? null };
  const [enabled, setEnabled] = useState<ChannelId[]>(CHANNELS.map(channel => channel.id));
  const [filter, setFilter] = useState<"all" | "catalysts">("all");
  const [search, setSearch] = useState("");
  const items = visibleNews(data.items, enabled);
  const health = data.health.filter(plugin => enabled.includes(plugin.channel));
  const online = health.filter(plugin => plugin.status === "ONLINE").length;
  const coverageComplete = enabled.length > 0 && health.length === enabled.length && health.every(plugin => plugin.status === "ONLINE");
  const fullCoverage = data.headline_coverage.filter(story => story.channels.some(channel => enabled.includes(channel)));
  const anomalies = zeroNewsAnomalies(data.volatility, fullCoverage, coverageComplete && !isRefetchError);
  const shown = items.filter(item => (filter === "all" || item.channel_consensus_count >= 3 || item.matched_tickers.length > 0) && `${item.headline} ${item.matched_tickers.join(" ")}`.toLowerCase().includes(search.toLowerCase()));
  const consensus = items.filter(item => item.channel_consensus_count >= 3).length;
  return (
    <section className="news-wire" id="news-wire" aria-labelledby="news-wire-title">
      <div className="wire-heading">
        <div>
          <span className="wire-eyebrow"><Radio size={13} /> GLOBAL INTELLIGENCE / {CHANNELS.length} CHANNELS</span>
          <h2 id="news-wire-title">Global news. <span>Live wire.</span></h2>
        </div>
        <div className="wire-summary">
          <div><span>NETWORKS ONLINE</span><strong>{String(online).padStart(2, "0")}<small> / {String(enabled.length).padStart(2, "0")}</small></strong></div>
          <div><span>WIRE CONSENSUS</span><strong>{String(consensus).padStart(2, "0")}<Activity size={17} /></strong></div>
        </div>
      </div>

      <div className="wire-plugins" aria-label="News channel plugins">
        {CHANNELS.map(channel => {
          const plugin = data.health.find(p => p.channel === channel.id);
          const active = enabled.includes(channel.id);
          const connected = plugin?.status === "ONLINE";
          return <label key={channel.id} className={`wire-plugin liquid-glass-chip ${active ? "is-enabled" : "is-muted"}`} title={`${channel.label}: ${plugin?.detail ?? "Connecting"}`}>
            <span className={`wire-status-dot ${connected ? "is-online" : "is-degraded"}`} aria-label={connected ? "Online" : "Degraded"} />
            <span className="wire-plugin-name">{channel.label}</span>
            <span className="wire-count">{plugin?.count ?? 0}</span>
            <Switch checked={active} aria-label={`Enable ${channel.label}`} onCheckedChange={checked => setEnabled(current => checked ? [...current, channel.id] : current.filter(id => id !== channel.id))} className="wire-switch" />
          </label>;
        })}
      </div>

      <div ref={wireGlassRef} className="wire-terminal liquid-glass liquid-glass--hover">
        <div className="wire-toolbar">
          <div className="wire-terminal-label"><span className={`wire-status-dot ${online > 0 ? "is-online" : "is-degraded"}`} /> MULTI-CHANNEL WIRE <span className="wire-toolbar-count">{shown.length}</span></div>
          <div className="wire-tools">
            <div className="wire-segment" aria-label="Feed view">
              <Button variant="ghost" size="sm" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>ALL NEWS</Button>
              <Button variant="ghost" size="sm" aria-pressed={filter === "catalysts"} onClick={() => setFilter("catalysts")}>CATALYSTS</Button>
            </div>
            <input className="wire-search" aria-label="Search news or ticker" placeholder="Search news / ticker" value={search} onChange={event => setSearch(event.target.value)} />
            <Button variant="ghost" size="icon" aria-label="Refresh news" title="Refresh news" disabled={isFetching} onClick={() => void refetch()}><RefreshCw className={isFetching ? "wire-spinning" : ""} /></Button>
          </div>
        </div>

        {anomalies.length > 0 && <div className="wire-alert" role="alert">
          <ShieldAlert size={24} />
          <div><strong>DARK-HORSE ALERT: ZERO PUBLIC CATALYST DETECTED</strong><span>{anomalies.map(signal => `${signal.ticker} · ${Math.abs(signal.sigma).toFixed(1)}σ · 0 HEADLINES`).join(" / ")}</span></div>
        </div>}

        <div className="wire-coverage">
          <span><ShieldAlert size={13} /> {data.volatility === null ? "VOLATILITY LINK: NOT CONNECTED" : coverageComplete ? "ZERO-NEWS MONITOR: ACTIVE" : "ZERO-NEWS MONITOR: INCOMPLETE COVERAGE"}</span>
          <span>{isRefetchError ? "REFRESH FAILED · LAST RECEIVED NEWS" : `${online}/${enabled.length} SOURCES ONLINE`}</span>
        </div>
        <div className="wire-feed" tabIndex={0} aria-label="Live news headlines" aria-busy={isFetching}>
          {shown.map(item => {
            const channel = CHANNELS.find(c => c.id === item.channel);
            return <article className="wire-story" key={item.id}>
              <div className="wire-story-top"><span className="wire-source">[{item.publisher ?? channel?.tag ?? item.channel.toUpperCase()}]</span><time dateTime={item.timestamp_utc} aria-label={now ? undefined : "Publication age loading"}>{now ? relativeTime(item.timestamp_utc, now) : "—"}</time></div>
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="wire-headline">{item.headline}<ArrowUpRight size={17} aria-hidden="true" /></a>
              <div className="wire-story-bottom">
                <div className="wire-story-tags">{item.matched_tickers.length ? item.matched_tickers.map(ticker => <button key={ticker} type="button" className="wire-ticker" onClick={() => window.dispatchEvent(new CustomEvent("neuroquant:select-ticker", { detail: ticker }))} aria-label={`Show ${ticker} in the hero chart`}>{ticker}</button>) : <span className="wire-ticker wire-unmapped">UNMAPPED</span>}{item.impact_matches?.some(match => match.layer === "POLICY_EXPERIMENTAL") && <span className="wire-macro">POLICY · EXPERIMENTAL</span>}{item.channel_consensus_count >= 3 && <span className="wire-consensus"><Radio size={12} /> {item.channel_consensus_count}X WIRE CONSENSUS</span>}{item.urgency_tag === "MACRO_CATALYST" && <span className="wire-macro">MACRO CATALYST</span>}</div>
                <span className="wire-sentiment">{item.sentiment_score > 0 ? "POSITIVE" : item.sentiment_score < 0 ? "NEGATIVE" : "NEUTRAL"}</span>
              </div>
            </article>;
          })}
          {shown.length === 0 && <div className="wire-empty"><WifiOff size={26} /><strong>{enabled.length === 0 ? "ALL CHANNELS MUTED" : search ? "NO MATCHING HEADLINES" : filter === "catalysts" ? "NO MATCHING CATALYSTS" : "AWAITING HEADLINES"}</strong><span>{enabled.length === 0 ? "0 ACTIVE NETWORKS" : `${online} CONNECTED SOURCES`}</span></div>}
        </div>
        <div className="wire-footer"><span><Radio size={12} /> {isFetching ? "SYNCING" : "20S REFRESH"} · RSS / JSON</span><span>{NEUROQUANT_UNIVERSE.length}-TICKER UNIVERSE{data.universe_provisional ? " · PROVISIONAL" : ""}</span></div>
      </div>
      {data.health.some(p => p.status === "DEGRADED") && <div className="wire-health-note">{data.health.filter(p => p.status === "DEGRADED").map(p => `${CHANNELS.find(c => c.id === p.channel)?.label}: ${p.detail}`).join(" · ")}</div>}
    </section>
  );
}

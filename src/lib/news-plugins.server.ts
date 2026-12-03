import { XMLParser, XMLValidator } from "fast-xml-parser";
import { CHANNELS, deduplicateNews, newsVelocity, type ChannelId, type NewsItem, type NewsStream, type PluginHealth } from "./news";
import { linkNewsImpact } from "./news-impact-linker";

const parser = new XMLParser({ ignoreAttributes: false, processEntities: true });
const array = (value: unknown): unknown[] => value == null ? [] : Array.isArray(value) ? value : [value];
const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" ? value as Record<string, unknown> : {};
const text = (value: unknown): string => {
  if (typeof value === "string" || typeof value === "number") return String(value);
  const nested = record(value)["#text"];
  return typeof nested === "string" || typeof nested === "number" ? String(nested) : "";
};
function normalize(channel: ChannelId, network: string, headline: string, url: string, date: string, sentiment = 0): NewsItem | null {
  const timestamp = Date.parse(date);
  let parsedUrl: URL;
  try { parsedUrl = new URL(url); } catch { return null; }
  const now = Date.now();
  if (!headline || !Number.isFinite(timestamp) || timestamp > now + 60_000 || !["http:", "https:"].includes(parsedUrl.protocol) || /(^|\.)news\.google\.com$/i.test(parsedUrl.hostname)) return null;
  const cleaned = headline.replace(/<[^>]*>/g, "").trim();
  const macro = /\b(FED|RATE|SEC|EARNINGS|BUYOUT)\b|M&A/i.test(cleaned);
  const positive = /\b(surge|gain|beat|rally|growth)\b/i.test(cleaned);
  const negative = /\b(fall|drop|miss|loss|cut|crash)\b/i.test(cleaned);
  let hash = 2166136261;
  for (const char of url + cleaned) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const link = linkNewsImpact(cleaned, { feedHealthy: true, url: parsedUrl.toString() });
  if (!link.canonicalUrl) return null;
  const impact_matches = link.impacts;
  return { id: (hash >>> 0).toString(16), channel, headline: cleaned, url: link.canonicalUrl, timestamp_utc: new Date(timestamp).toISOString(), matched_tickers: [...new Set(impact_matches.map(match => match.ticker))], impact_matches, urgency_tag: macro ? "MACRO_CATALYST" : "NEWS", sentiment_score: sentiment || (Number(positive) - Number(negative)) * 0.4, publisher: network.toUpperCase(), channels: [channel], networks: [network], channel_consensus_count: 1 };
}
export abstract class BaseNewsPlugin {
  constructor(public channel: ChannelId) {}
  abstract fetch(): Promise<{ items: NewsItem[]; degraded: boolean; detail: string }>;
  protected async request(url: string) {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(4000),
          headers: {
            Accept: "application/rss+xml, application/xml, application/atom+xml, application/json, text/xml",
            "User-Agent": "NeuroQuant/1.0 (market-telemetry@neuroquant.app)",
          },
        });
        if (response.ok) return response;
        lastError = new Error(`Source unavailable (${response.status})`);
      } catch (error) {
        lastError = error;
      }
      if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 150));
    }
    throw lastError instanceof Error ? lastError : new Error("Source unavailable");
  }
}
class RSSPlugin extends BaseNewsPlugin {
  constructor(channel: ChannelId, private feeds: { url: string; network: string }[]) { super(channel); }
  async fetch() {
    const results = await Promise.allSettled(this.feeds.map(async feed => {
      const xml = await (await this.request(feed.url)).text();
      if (xml.length > 2_000_000 || XMLValidator.validate(xml) !== true) throw new Error("Invalid feed");
      const root = record(parser.parse(xml));
      const rss = record(record(root["rss"])["channel"]);
      const atom = record(root["feed"]);
      if (!root["rss"] && !root["feed"]) throw new Error("Invalid feed");
      const entries = array(rss["item"] ?? atom["entry"]);
      return entries.slice(0, 100).flatMap(value => {
        const item = record(value);
        const link = typeof item["link"] === "string" ? item["link"] : text(record(array(item["link"])[0])["@_href"]);
        const source = text(item["source"]).toLowerCase();
        const network = feed.network === "institutional" ? (source.includes("bloomberg") ? "bloomberg" : source.includes("reuters") ? "reuters" : "wsj") : feed.network;
        const itemChannel = network === "wsj" ? "wsj" : this.channel;
        const normalized = normalize(itemChannel, network, text(item["title"]), link, text(item["pubDate"] ?? item["published"] ?? item["updated"]));
        return normalized ? [normalized] : [];
      });
    }));
    const items = results.flatMap(result => result.status === "fulfilled" ? result.value : []);
    const indirectOnlySource = this.feeds.some(feed => feed.url.includes("news.google.com"));
    const degraded = results.some(result => result.status === "rejected") || indirectOnlySource;
    return { items, degraded, detail: indirectOnlySource ? "Indirect links excluded; direct publisher coverage unavailable" : degraded ? "Feed unavailable or timed out" : "RSS connected" };
  }
}
class JSONPlugin extends BaseNewsPlugin {
  constructor(private finnhubKey: string | undefined, private marketauxKey: string | undefined) { super("finnhub"); }
  async fetch() {
    if (!this.finnhubKey && !this.marketauxKey) return { items: [], degraded: true, detail: "API credentials required" };
    const jobs: Promise<NewsItem[]>[] = [];
    if (this.finnhubKey) jobs.push((async () => {
      const data: unknown = await (await this.request(`https://finnhub.io/api/v1/news?category=general&token=${encodeURIComponent(this.finnhubKey ?? "")}`)).json();
      if (!Array.isArray(data)) throw new Error("Invalid response");
      return data.flatMap(value => {
        const row = record(value);
        const item = normalize("finnhub", "finnhub", text(row["headline"]), text(row["url"]), new Date(Number(row["datetime"]) * 1000).toISOString());
        return item ? [item] : [];
      });
    })());
    if (this.marketauxKey) jobs.push((async () => {
      const body: unknown = await (await this.request(`https://api.marketaux.com/v1/news/all?language=en&api_token=${encodeURIComponent(this.marketauxKey ?? "")}`)).json();
      const data = record(body)["data"];
      if (!Array.isArray(data)) throw new Error("Invalid response");
      return data.flatMap(value => {
        const row = record(value);
        const sentiment = Number(record(array(row["entities"])[0])["sentiment_score"]) || 0;
        const item = normalize("finnhub", "marketaux", text(row["title"]), text(row["url"]), text(row["published_at"]), Math.max(-1, Math.min(1, sentiment)));
        return item ? [item] : [];
      });
    })());
    const results = await Promise.allSettled(jobs);
    return { items: results.flatMap(r => r.status === "fulfilled" ? r.value : []), degraded: results.some(r => r.status === "rejected"), detail: "JSON feed" };
  }
}
const google = (query: string) => `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
export function pluginRegistry(finnhubKey?: string, marketauxKey?: string): BaseNewsPlugin[] {
  return [
    new RSSPlugin("cnbc", [{ network: "cnbc", url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664" }]),
    new RSSPlugin("institutional", [{ network: "institutional", url: google("when:4h (site:reuters.com OR site:bloomberg.com)") }]),
    new RSSPlugin("marketwatch", [{ network: "marketwatch", url: "https://feeds.marketwatch.com/marketwatch/realtimeheadlines" }]),
    new RSSPlugin("ft", [{ network: "ft", url: "https://www.ft.com/?format=rss" }]),
    new RSSPlugin("wsj", [{ network: "wsj", url: google("when:4h site:wsj.com") }]),
    new RSSPlugin("yahoo", [{ network: "yahoo", url: "https://finance.yahoo.com/news/rssindex" }]),
    new RSSPlugin("seekingalpha", [{ network: "seekingalpha", url: "https://seekingalpha.com/market_currents.xml" }]),
    new RSSPlugin("nasdaq", [{ network: "nasdaq", url: "https://www.nasdaq.com/feed/rssoutbound?category=Markets" }]),
    new RSSPlugin("sec", [
      { network: "sec-4", url: "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=4&count=40&output=atom" },
      { network: "sec-8k", url: "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=8-K&count=40&output=atom" },
    ]),
    new RSSPlugin("centralbank", [{ network: "fed", url: "https://www.federalreserve.gov/feeds/press_all.xml" }, { network: "ecb", url: "https://www.ecb.europa.eu/rss/pub.html" }]),
    new RSSPlugin("etmarkets", [{ network: "etmarkets", url: "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms" }]),
    new JSONPlugin(finnhubKey, marketauxKey),
  ];
}
async function mapPool<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<PromiseSettledResult<R>[]> {
  const results = new Array<PromiseSettledResult<R>>(items.length);
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      const item = items[idx];
      if (item === undefined) break;
      try { results[idx] = { status: "fulfilled", value: await fn(item, idx) }; }
      catch (reason) { results[idx] = { status: "rejected", reason }; }
    }
  }));
  return results;
}
let cached: { until: number; data: NewsStream } | undefined;
let lastSuccessfulFetchUtc: string | null = null;
async function collect(finnhubKey?: string, marketauxKey?: string): Promise<NewsStream> {
  const plugins = pluginRegistry(finnhubKey, marketauxKey);
  const results = await mapPool(plugins, 6, plugin => plugin.fetch());
  const all: NewsItem[] = [];
  const health: PluginHealth[] = CHANNELS.map((channel, index) => {
    const result = results[index];
    if (!result || result.status === "rejected") return { channel: channel.id, status: "DEGRADED", count: 0, detail: "Feed unavailable or timed out" };
    all.push(...result.value.items);
    return { channel: channel.id, status: result.value.degraded ? "DEGRADED" : "ONLINE", count: result.value.items.length, detail: result.value.detail };
  });
  const now = Date.now();
  const recent = all.filter(item => Date.parse(item.timestamp_utc) <= now && Date.parse(item.timestamp_utc) >= now - 86_400_000);
  const items = deduplicateNews(recent);
  if (health.some(source => source.status === "ONLINE")) lastSuccessfulFetchUtc = new Date(now).toISOString();
  return { items, headline_coverage: items.map(item => ({ channels: item.channels, matched_tickers: item.matched_tickers })), health, velocity: newsVelocity(items, now), generated_at: new Date(now).toISOString(), last_successful_fetch_utc: lastSuccessfulFetchUtc, healthy_sources_count: health.filter(source => source.status === "ONLINE").length, total_sources_count: health.length, volatility: null, universe_provisional: false };
}
export async function getNewsStream(finnhubKey?: string, marketauxKey?: string) {
  if (cached && cached.until > Date.now()) return cached.data;
  const data = await collect(finnhubKey, marketauxKey);
  cached = { until: Date.now() + 20_000, data };
  return data;
}

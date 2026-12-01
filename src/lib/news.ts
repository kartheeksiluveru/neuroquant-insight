export const CHANNELS = [
  { id: "cnbc", label: "CNBC", tag: "CNBC LIVE" },
  { id: "institutional", label: "BLOOMBERG/REUTERS", tag: "INSTITUTIONAL WIRE" },
  { id: "marketwatch", label: "MARKETWATCH", tag: "MARKETWATCH LIVE" },
  { id: "ft", label: "FT", tag: "FT WIRE" },
  { id: "wsj", label: "WSJ", tag: "WSJ WIRE" },
  { id: "seekingalpha", label: "SEEKING ALPHA", tag: "SA LIVE" },
  { id: "nasdaq", label: "NASDAQ", tag: "NASDAQ WIRE" },
  { id: "centralbank", label: "FED/ECB", tag: "FED/ECB WIRE" },
  { id: "finnhub", label: "FINNHUB", tag: "FINNHUB WIRE" },
] as const;
export type ChannelId = (typeof CHANNELS)[number]["id"];
export const NEUROQUANT_UNIVERSE = ["NVDA", "TSLA", "PLTR", "AMD", "COIN", "MSTR", "NFLX", "AAPL", "MSFT", "AMZN", "GOOGL", "META", "GS", "JPM", "BAC", "BA", "INTC", "DIS", "PFE", "MRNA", "LLY", "SPY", "QQQ", "XLE", "^VIX"];
const aliases: Record<string, string[]> = { NVDA: ["NVIDIA"], TSLA: ["TESLA"], AAPL: ["APPLE"], MSFT: ["MICROSOFT"], AMZN: ["AMAZON"], GOOGL: ["GOOGLE", "ALPHABET"], META: ["META"], AMD: ["ADVANCED MICRO DEVICES"], PLTR: ["PALANTIR"], COIN: ["COINBASE"], MSTR: ["MICROSTRATEGY"], JPM: ["JPMORGAN"], GS: ["GOLDMAN SACHS"], BAC: ["BANK OF AMERICA"], BA: ["BOEING"], NFLX: ["NETFLIX"], INTC: ["INTEL"], DIS: ["DISNEY"], PFE: ["PFIZER"], MRNA: ["MODERNA"], LLY: ["ELI LILLY"], "^VIX": ["VIX", "VOLATILITY INDEX"] };
export interface NewsItem {
  id: string; channel: ChannelId; headline: string; url: string; timestamp_utc: string;
  matched_tickers: string[]; urgency_tag: string; sentiment_score: number;
  channels: ChannelId[]; networks: string[]; channel_consensus_count: number;
}
export interface PluginHealth { channel: ChannelId; status: "ONLINE" | "DEGRADED"; count: number; detail: string }
export interface VolatilitySignal { ticker: string; sigma: number }
export interface NewsStream { items: NewsItem[]; headline_coverage: Pick<NewsItem, "channels" | "matched_tickers">[]; health: PluginHealth[]; velocity: Record<string, number>; generated_at: string; volatility: VolatilitySignal[] | null; universe_provisional: boolean }
export function matchTickers(headline: string) {
  const upper = headline.toUpperCase();
  return NEUROQUANT_UNIVERSE.filter(ticker => [ticker, ...(aliases[ticker] ?? [])].some(term => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^A-Z0-9])${escaped}(?=$|[^A-Z0-9])`).test(upper);
  }));
}
export function headlineSimilarity(a: string, b: string) {
  const tokens = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean));
  const left = tokens(a), right = tokens(b);
  const intersection = [...left].filter(token => right.has(token)).length;
  const union = new Set([...left, ...right]).size;
  return union ? intersection / union : 0;
}
export function deduplicateNews(items: NewsItem[]) {
  const result: NewsItem[] = [];
  for (const item of [...items].sort((a, b) => Date.parse(b.timestamp_utc) - Date.parse(a.timestamp_utc))) {
    const existing = result.find(story => Math.abs(Date.parse(story.timestamp_utc) - Date.parse(item.timestamp_utc)) <= 600_000 && headlineSimilarity(story.headline, item.headline) > 0.75);
    if (!existing) { result.push({ ...item, channels: [...item.channels], networks: [...item.networks], matched_tickers: [...item.matched_tickers] }); continue; }
    existing.channels = [...new Set([...existing.channels, ...item.channels])];
    existing.networks = [...new Set([...existing.networks, ...item.networks])];
    existing.matched_tickers = [...new Set([...existing.matched_tickers, ...item.matched_tickers])];
    existing.channel_consensus_count = existing.networks.length;
    if (existing.channel_consensus_count >= 3) existing.urgency_tag = "HIGH_VELOCITY_CATALYST";
  }
  return result;
}
export function visibleNews(items: NewsItem[], enabled: ChannelId[]) {
  return items.filter(item => item.channels.some(channel => enabled.includes(channel))).map(item => {
    const channels = item.channels.filter(channel => enabled.includes(channel));
    const networks = item.networks.filter(network => channels.includes(networkChannel(network)));
    return { ...item, channel: channels[0] ?? item.channel, channels, networks, channel_consensus_count: networks.length };
  });
}
export function networkChannel(network: string): ChannelId {
  if (network === "reuters" || network === "bloomberg") return "institutional";
  if (network === "fed" || network === "ecb") return "centralbank";
  if (network === "marketaux") return "finnhub";
  return CHANNELS.find(channel => channel.id === network)?.id ?? "institutional";
}
export function newsVelocity(items: NewsItem[], now: number) {
  const velocity: Record<string, number> = Object.fromEntries(NEUROQUANT_UNIVERSE.map(ticker => [ticker, 0]));
  for (const item of items) {
    const age = now - Date.parse(item.timestamp_utc);
    if (age < 0 || age > 600_000) continue;
    for (const ticker of item.matched_tickers) velocity[ticker] = (velocity[ticker] ?? 0) + 1;
  }
  return velocity;
}
export function zeroNewsAnomalies(signals: VolatilitySignal[] | null, items: Pick<NewsItem, "matched_tickers">[], coverageComplete: boolean) {
  if (!signals || !coverageComplete) return [];
  return signals.filter(signal => Math.abs(signal.sigma) > 3 && !items.some(item => item.matched_tickers.includes(signal.ticker)));
}
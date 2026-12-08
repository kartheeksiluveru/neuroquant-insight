import { NEUROQUANT_100_UNIVERSE, type UniverseTicker } from "./universe";
import { matchTickers, type ChannelId } from "./news";

export type ImpactLayer = "DIRECT_ALIAS" | "POLICY_EXPERIMENTAL";
export type ImpactDirection = "TAILWIND" | "HEADWIND" | "UNSPECIFIED";
export interface NewsImpactMatch {
  ticker: UniverseTicker;
  layer: ImpactLayer;
  rulePriority: number;
  direction: ImpactDirection;
}

const BANKS: UniverseTicker[] = ["BAC", "C", "COF", "GS", "JPM", "MS", "SCHW", "USB", "WFC", "BLK"];
const INDUSTRIALS: UniverseTicker[] = ["BA", "CAT", "DE", "EMR", "FDX", "GE", "GEV", "GD", "UPS"];

export function linkNewsImpact(headline: string, channel: ChannelId): NewsImpactMatch[] {
  const direct = matchTickers(headline);
  const matches: NewsImpactMatch[] = direct.map(ticker => ({ ticker: ticker as UniverseTicker, layer: "DIRECT_ALIAS", rulePriority: 1, direction: "UNSPECIFIED" }));
  const upper = headline.toUpperCase();
  const fedRatePolicy = /\b(FEDERAL RESERVE|FED)\b.{0,50}\b(RATE|RATES|INTEREST)\b.{0,40}\b(RAISE|RAISES|CUT|CUTS|HOLD|HOLDS|HIKE|HIKES)\b/.test(upper) || /\b(RAISE|RAISES|CUT|CUTS|HOLD|HOLDS|HIKE|HIKES)\b.{0,40}\b(RATE|RATES|INTEREST)\b.{0,50}\b(FEDERAL RESERVE|FED)\b/.test(upper);
  const steelTariff = /\b(STEEL|ALUMINUM|ALUMINIUM)\s+TARIFFS?\b/.test(upper) || /\bTARIFFS?\b.{0,40}\b(STEEL|ALUMINUM|ALUMINIUM)\b/.test(upper);
  const experimental: UniverseTicker[] = [];
  if (channel === "centralbank" && fedRatePolicy) experimental.push(...BANKS);
  if (steelTariff) experimental.push(...INDUSTRIALS);
  for (const ticker of experimental) {
    if (!matches.some(match => match.ticker === ticker)) matches.push({ ticker, layer: "POLICY_EXPERIMENTAL", rulePriority: 2, direction: "UNSPECIFIED" });
  }
  return matches.filter(match => (NEUROQUANT_100_UNIVERSE as readonly string[]).includes(match.ticker));
}

import { NEUROQUANT_100_UNIVERSE, TICKER_ALIASES, TICKER_NAMES, type UniverseTicker } from "./universe";

export type MatchType = "DIRECT_ALIAS" | "POLICY_SECTOR";
export type ImpactSentiment = "BULLISH" | "BEARISH" | "MIXED" | "UNCLEAR";
export interface AffectedStockImpact {
  ticker: UniverseTicker;
  matchType: MatchType;
  sentiment: ImpactSentiment;
  reason: string;
  rulePriority: number;
}

export type LinkStatus = "LINKED" | "UNLINKED" | "FEED_UNAVAILABLE";
export interface NewsLinkResult {
  status: LinkStatus;
  canonicalUrl: string | null;
  impacts: AffectedStockImpact[];
}

const ambiguous = new Set(["A", "C", "T", "GE", "IT", "ALL", "ON", "MO", "PM", "SO", "DE", "MA", "V"]);
const aliases: Partial<Record<UniverseTicker, string[]>> = {
  ...TICKER_ALIASES,
  AMZN: [...(TICKER_ALIASES.AMZN ?? []), "AWS"],
  MSFT: ["MICROSOFT", "AZURE"],
  LLY: ["OZEMPIC", "ELI LILLY"],
};

const policyRules: Array<{ phrases: string[]; tickers: string[]; reason: string }> = [
  { phrases: ["federal reserve", "fomc", "interest rate decision"], tickers: ["JPM", "BAC", "WFC", "GS", "MS", "C", "SCHW", "BLK"], reason: "Federal Reserve policy phrase" },
  { phrases: ["export control", "chip export", "semiconductor tariff"], tickers: ["NVDA", "AVGO", "AMD", "QCOM", "INTC", "TXN", "AMAT", "LRCX"], reason: "Semiconductor policy phrase" },
  { phrases: ["fda approval", "drug pricing", "medicare"], tickers: ["UNH", "LLY", "JNJ", "ABBV", "MRK", "PFE", "AMGN", "CVS"], reason: "Healthcare policy phrase" },
  { phrases: ["pentagon", "defense contract", "military aid"], tickers: ["LMT", "RTX", "NOC", "GD", "BA", "GE"], reason: "Defense policy phrase" },
  { phrases: ["opec", "crude oil", "grid reliability"], tickers: ["XOM", "CVX", "COP", "SLB", "NEE", "SO", "DUK"], reason: "Energy policy phrase" },
];
const tickerSet = new Set<string>(NEUROQUANT_100_UNIVERSE);

function escapeRegex(value: string) { return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function hasPhrase(text: string, phrase: string) {
  const words = escapeRegex(phrase.toUpperCase()).replace(/\\ /g, "\\s+");
  return new RegExp(`(^|[^A-Z0-9])${words}(?=$|[^A-Z0-9])`).test(text);
}
function hasUpperTickerToken(text: string, ticker: string) {
  const token = escapeRegex(ticker);
  return new RegExp(`(^|[^A-Za-z0-9])${token}(?=$|[^A-Za-z0-9])`).test(text);
}
function hasExplicitTickerToken(text: string, ticker: string) {
  const token = escapeRegex(ticker);
  return new RegExp(`(^|[^A-Za-z0-9])(?:\\$${token}|\\(${token}\\))(?=$|[^A-Za-z0-9])`).test(text);
}
function directMatches(headline: string): Set<UniverseTicker> {
  const upper = headline.toUpperCase();
  const found = new Set<UniverseTicker>();
  for (const ticker of NEUROQUANT_100_UNIVERSE) {
    const terms = [TICKER_NAMES[ticker], ...(aliases[ticker] ?? [])];
    if (ambiguous.has(ticker) ? hasExplicitTickerToken(headline, ticker) : hasUpperTickerToken(headline, ticker)) { found.add(ticker); continue; }
    for (const term of terms) {
      if (!term) continue;
      if (ambiguous.has(ticker)) {
        if (hasPhrase(upper, term)) { found.add(ticker); break; }
      } else if (hasPhrase(upper, term)) { found.add(ticker); break; }
    }
  }
  return found;
}

/** Exact word/company matching plus the deliberately narrow policy phrase groups. */
export function linkNewsImpact(headline: string, options: { feedHealthy: boolean; url?: string }): NewsLinkResult {
  if (!options.feedHealthy) return { status: "FEED_UNAVAILABLE", canonicalUrl: null, impacts: [] };
  let canonicalUrl: string | null = null;
  if (options.url) {
    try {
      const url = new URL(options.url);
      const redirectKeys = ["url", "target", "redirect", "redir", "destination", "u"];
      const hasRedirect = redirectKeys.some(key => url.searchParams.has(key));
      if (!["http:", "https:"].includes(url.protocol) || /(^|\.)news\.google\.com$/i.test(url.hostname) || hasRedirect) {
        return { status: "UNLINKED", canonicalUrl: null, impacts: [] };
      }
      canonicalUrl = url.toString();
    } catch { return { status: "UNLINKED", canonicalUrl: null, impacts: [] }; }
  }

  const direct = directMatches(headline);
  const impacts: AffectedStockImpact[] = [...direct].map(ticker => ({
    ticker, matchType: "DIRECT_ALIAS", sentiment: "UNCLEAR", reason: "Exact ticker, company name, or configured alias", rulePriority: 1,
  }));
  const upper = headline.toUpperCase();
  for (const rule of policyRules) {
    if (!rule.phrases.some(phrase => hasPhrase(upper, phrase))) continue;
    for (const ticker of rule.tickers) {
      if (!tickerSet.has(ticker) || direct.has(ticker as UniverseTicker)) continue;
      impacts.push({ ticker: ticker as UniverseTicker, matchType: "POLICY_SECTOR", sentiment: "UNCLEAR", reason: rule.reason, rulePriority: 2 });
    }
  }
  return { status: impacts.length ? "LINKED" : "UNLINKED", canonicalUrl, impacts };
}

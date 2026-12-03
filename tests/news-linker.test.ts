import { describe, expect, it } from "vitest";
import { linkNewsImpact } from "../src/lib/news-impact-linker";

const linked = (headline: string, url = "https://publisher.example/story") =>
  linkNewsImpact(headline, { feedHealthy: true, url });
const tickers = (headline: string) => linked(headline).impacts.map(match => match.ticker);

describe("news linker — labeled examples", () => {
  const directCases: Array<[string, string, string]> = [
    ["D01 AAPL token", "AAPL shares rise", "AAPL"],
    ["D02 dollar ticker", "$NVDA launches product", "NVDA"],
    ["D03 parenthesized ticker", "Results from (AMD) beat estimates", "AMD"],
    ["D04 legal company name", "Apple expands its services", "AAPL"],
    ["D05 configured AWS alias", "AWS cloud unit drives Amazon growth", "AMZN"],
    ["D06 configured Azure alias", "Azure expands enterprise cloud", "MSFT"],
    ["D07 Ozempic alias", "Ozempic demand grows", "LLY"],
    ["D08 company alias Adobe", "Adobe updates creative tools", "ADBE"],
    ["D09 company alias Caterpillar", "Caterpillar reports deliveries", "CAT"],
    ["D10 company alias JPMorgan", "JPMorgan announces results", "JPM"],
    ["D11 word bounded Tesla", "Tesla shares advance", "TSLA"],
    ["D12 word bounded Meta", "Meta updates its platform", "META"],
    ["D13 word bounded Visa", "Visa network processes more payments", "V"],
  ];
  for (const [label, headline, expected] of directCases) {
    it(label, () => expect(tickers(headline)).toContain(expected));
  }
  it("D14 ticker boundary rejects embedded symbols", () => expect(tickers("An AAPLX launch from another issuer")).not.toContain("AAPL"));
  it("D15 ticker token must be uppercase", () => expect(tickers("nvda shares rise")).not.toContain("NVDA"));

  const policyCases: Array<[string, string, string]> = [
    ["P01 federal reserve group", "Federal Reserve signals a policy update", "JPM"],
    ["P02 FOMC group", "FOMC publishes meeting notes", "BAC"],
    ["P03 interest rate decision group", "Interest rate decision expected today", "WFC"],
    ["P04 export control group", "New export control rules announced", "NVDA"],
    ["P05 chip export group", "Chip export restrictions discussed", "AVGO"],
    ["P06 semiconductor tariff group", "Semiconductor tariff proposal advances", "AMD"],
    ["P07 FDA approval group", "FDA approval process updated", "UNH"],
    ["P08 drug pricing group", "Drug pricing framework released", "LLY"],
    ["P09 Medicare group", "Medicare coverage bulletin released", "JNJ"],
    ["P10 Pentagon group", "Pentagon budget priorities change", "LMT"],
    ["P11 defense contract group", "Defense contract awarded", "RTX"],
    ["P12 military aid group", "Military aid package announced", "BA"],
    ["P13 OPEC group", "OPEC production decision arrives", "XOM"],
    ["P14 crude oil group", "Crude oil supply shifts", "CVX"],
    ["P15 grid reliability group", "Grid reliability plan published", "NEE"],
    ["P16 exact policy tag", "Federal Reserve statement", "POLICY_SECTOR"],
  ];
  for (const [label, headline, expected] of policyCases) {
    it(label, () => {
      const result = linked(headline);
      if (expected === "POLICY_SECTOR") expect(result.impacts.some(match => match.matchType === expected)).toBe(true);
      else expect(tickers(headline)).toContain(expected);
    });
  }

  const noMatchCases: Array<[string, string]> = [
    ["A01 ambiguous A false positive", "A plan for a new market; C is not a company anchor"],
    ["A02 ambiguous C false positive", "C is a letter in this unrelated sentence"],
    ["A03 federal is not federal reserve", "A federal proposal attracts no sector mapping"],
    ["A04 ordinary word all", "All firms reviewed the report"],
    ["A05 ordinary word on", "On Tuesday the team met"],
    ["A06 ordinary word so", "So far the story is quiet"],
    ["A07 antitrust without company", "Antitrust review begins"],
    ["A08 no company mention", "Markets were mixed today"],
    ["A09 ambiguous standalone GE", "GE was only used as two letters here"],
  ];
  for (const [label, headline] of noMatchCases) {
    it(label, () => expect(tickers(headline)).toEqual([]));
  }

  it("A10 explicit dollar C is accepted", () => expect(tickers("$C shares react")).toContain("C"));
  it("A11 parenthesized C is accepted", () => expect(tickers("(C) shares react")).toContain("C"));
  it("F01 unhealthy feed cannot link a dark horse", () => expect(linkNewsImpact("$NVDA", { feedHealthy: false }).status).toBe("FEED_UNAVAILABLE"));
  it("U01 rejects Google News redirect hosts", () => expect(linked("AAPL update", "https://news.google.com/articles/x").status).toBe("UNLINKED"));
  it("U02 rejects redirect query URLs", () => expect(linked("AAPL update", "https://publisher.example/?url=https://elsewhere.example").status).toBe("UNLINKED"));
  it("U03 returns canonical publisher URL", () => expect(linked("AAPL update").canonicalUrl).toBe("https://publisher.example/story"));
  it("S01 sentiment defaults to unclear", () => expect(linked("AAPL update").impacts[0]?.sentiment).toBe("UNCLEAR"));
  it("S02 policy reason is attached", () => expect(linked("FOMC publishes notes").impacts[0]?.reason).toBe("Federal Reserve policy phrase"));
});

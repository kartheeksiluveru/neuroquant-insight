import { describe, expect, it } from "vitest";
import { deduplicateNews, headlineSimilarity, matchTickers, newsVelocity, visibleNews, zeroNewsAnomalies, type ChannelId, type NewsItem } from "@/lib/news";
const item = (channel: ChannelId, headline = "NVDA earnings beat estimates as shares surge", timestamp = "2026-12-01T06:00:00Z"): NewsItem => ({ id: channel, channel, channels: [channel], networks: [channel], headline, url: "https://example.com/story", timestamp_utc: timestamp, matched_tickers: ["NVDA"], urgency_tag: "NEWS", sentiment_score: 0, channel_consensus_count: 1 });
describe("News wire rules", () => {
  it("matches ticker symbols and company aliases", () => { expect(matchTickers("Nvidia and TSLA earnings")).toEqual(["NVDA", "TSLA"]); });
  it("requires greater than 75 percent token overlap", () => { expect(headlineSimilarity("one two three", "one two three four")).toBe(0.75); expect(deduplicateNews([item("cnbc", "one two three"), item("ft", "one two three four")])).toHaveLength(2); });
  it("marks three distinct networks as a high velocity catalyst", () => { const stories = deduplicateNews([item("cnbc"), item("ft"), item("marketwatch")]); expect(stories).toHaveLength(1); expect(stories[0]?.channel_consensus_count).toBe(3); expect(stories[0]?.urgency_tag).toBe("HIGH_VELOCITY_CATALYST"); });
  it("does not count repeated headlines from the same network as consensus", () => { expect(deduplicateNews([item("cnbc"), item("cnbc"), item("cnbc")])[0]?.channel_consensus_count).toBe(1); });
  it("does not merge stories more than ten minutes apart", () => { expect(deduplicateNews([item("cnbc"), item("ft", undefined, "2026-12-01T06:10:01Z")])).toHaveLength(2); });
  it("muting a source removes its headlines and consensus contribution", () => { const stories = deduplicateNews([item("cnbc"), item("ft"), item("marketwatch")]); expect(visibleNews(stories, ["ft"])[0]?.channel_consensus_count).toBe(1); expect(visibleNews(stories, [])).toHaveLength(0); });
  it("counts unique ticker stories only in the ten-minute velocity window", () => { expect(newsVelocity([item("cnbc"), item("ft", "Other NVDA story", "2026-12-01T05:49:59Z")], Date.parse("2026-12-01T06:00:00Z"))["NVDA"]).toBe(1); });
  it("alerts only above three sigma with zero headlines", () => { expect(zeroNewsAnomalies([{ ticker: "TSLA", sigma: 3 }, { ticker: "SPY", sigma: 3.1 }, { ticker: "NVDA", sigma: 4 }], [item("cnbc")], true)).toEqual([{ ticker: "SPY", sigma: 3.1 }]); });
  it("does not claim zero news when sources are unavailable", () => { expect(zeroNewsAnomalies([{ ticker: "SPY", sigma: 4 }], [], false)).toEqual([]); });
  it("does not fabricate anomalies without live volatility data", () => { expect(zeroNewsAnomalies(null, [], true)).toEqual([]); });
});
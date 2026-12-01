import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CHANNELS, newsVelocity, visibleNews, type ChannelId } from "@/lib/news";
export const Route = createFileRoute("/api/news/stream")({
  server: { handlers: { GET: async ({ request }) => {
    const value = new URL(request.url).searchParams.get("channels") ?? "all";
    const valid = z.string().max(150).refine(v => v === "all" || v.split(",").every(id => CHANNELS.some(c => c.id === id))).safeParse(value);
    if (!valid.success) return Response.json({ error: "Invalid channels" }, { status: 400 });
    const { getNewsStream } = await import("@/lib/news-plugins.server");
    const stream = await getNewsStream(process.env["FINNHUB_API_KEY"], process.env["MARKETAUX_API_KEY"]);
    const enabled: ChannelId[] = CHANNELS.filter(c => value === "all" || value.split(",").includes(c.id)).map(c => c.id);
    const items = visibleNews(stream.items, enabled);
    return Response.json({ ...stream, items: items.slice(0, 50), velocity: newsVelocity(items, Date.parse(stream.generated_at)), health: stream.health.filter(h => enabled.includes(h.channel)) }, { headers: { "Cache-Control": "s-maxage=20, stale-while-revalidate=40" } });
  } } },
});
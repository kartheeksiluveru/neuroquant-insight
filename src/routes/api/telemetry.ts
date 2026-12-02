import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/telemetry")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { getLatestCycle10m } = await import("@/lib/market.server");
          const cycle = await getLatestCycle10m(
            process.env["FINNHUB_API_KEY"],
            process.env["MARKETAUX_API_KEY"],
          );
          return Response.json(cycle, {
            headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=60" },
          });
        } catch {
          return Response.json({ error: "Telemetry is temporarily unavailable" }, { status: 503 });
        }
      },
    },
  },
});

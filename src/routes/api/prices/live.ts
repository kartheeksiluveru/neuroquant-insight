import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/prices/live")({
  server: {
    handlers: {
      GET: async () => {
        const { getLivePrices } = await import("@/lib/market.server");
        return Response.json(await getLivePrices(), {
          headers: { "Cache-Control": "s-maxage=5, stale-while-revalidate=10" },
        });
      },
    },
  },
});

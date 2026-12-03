import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/telemetry/latest")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { readLatestHourlyCycle } = await import("@/lib/hourly-cycle.server");
          return Response.json(await readLatestHourlyCycle(), {
            headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=60" },
          });
        } catch (error) {
          console.error("[Hourly telemetry] Read failed", error);
          return Response.json({ error: "Hourly telemetry is unavailable" }, { status: 503 });
        }
      },
    },
  },
});

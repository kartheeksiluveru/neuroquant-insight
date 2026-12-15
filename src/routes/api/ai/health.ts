import { createFileRoute } from "@tanstack/react-router";
import { aiHttpHandlers } from "@/ai/api";

export const Route = createFileRoute("/api/ai/health")({
  server: { handlers: { GET: ({ request }) => aiHttpHandlers.health(request) } },
});

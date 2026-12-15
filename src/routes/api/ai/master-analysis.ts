import { createFileRoute } from "@tanstack/react-router";
import { aiHttpHandlers } from "@/ai/api";

export const Route = createFileRoute("/api/ai/master-analysis")({
  server: { handlers: { POST: ({ request }) => aiHttpHandlers.masterAnalysis(request) } },
});

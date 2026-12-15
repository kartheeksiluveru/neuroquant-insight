import { createFileRoute } from "@tanstack/react-router";
import { aiHttpHandlers } from "@/ai/api";

export const Route = createFileRoute("/api/ai/influence-review")({
  server: { handlers: { POST: ({ request }) => aiHttpHandlers.influenceReview(request) } },
});

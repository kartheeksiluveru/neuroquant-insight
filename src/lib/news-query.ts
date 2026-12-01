import { queryOptions } from "@tanstack/react-query";
import { initialNewsStream } from "./news.functions";
import type { NewsStream } from "./news";
export const newsQueryOptions = queryOptions({
  queryKey: ["news-stream"],
  queryFn: async (): Promise<NewsStream> => {
    if (typeof window === "undefined") return initialNewsStream();
    const response = await fetch("/api/news/stream?channels=all");
    if (!response.ok) throw new Error("News stream unavailable");
    return response.json();
  },
  staleTime: 20_000,
  refetchInterval: 20_000,
  retry: 1,
});
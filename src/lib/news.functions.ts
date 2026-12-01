import { createServerFn } from "@tanstack/react-start";
export const initialNewsStream = createServerFn({ method: "GET" }).handler(async () => {
  const { getNewsStream } = await import("./news-plugins.server");
  const stream = await getNewsStream(process.env["FINNHUB_API_KEY"], process.env["MARKETAUX_API_KEY"]);
  return { ...stream, items: stream.items.slice(0, 50) };
});
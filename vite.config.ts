import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

const sourceDirectory = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig(({ command, mode }) => {
  if (command === "serve" && mode === "development") {
    const developmentEnv = loadEnv(mode, process.cwd(), "");
    for (const [name, value] of Object.entries(developmentEnv)) {
      if (process.env[name] === undefined) process.env[name] = value;
    }
  }

  return {
    plugins: [
      tanstackStart({
        server: { entry: "server" },
      }),
      ...(command === "build"
        ? [nitro({ preset: "cloudflare-module", plugins: ["./src/plugins/cron.ts"] })]
        : []),
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: { "@": sourceDirectory },
      tsconfigPaths: true,
      dedupe: ["react", "react-dom", "react/jsx-runtime", "@tanstack/react-query"],
    },
    server: {
      host: "::",
      port: 8080,
      allowedHosts: [".vercel.run"],
    },
    build: {
      rolldownOptions: {
        external: ["cloudflare:workers"],
      },
    },
  };
});

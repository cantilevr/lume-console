import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { headersFor } from "./build/headers.ts";

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "react",
      routesDirectory: "src/app/routes",
      generatedRouteTree: "src/app/route-tree.gen.ts",
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
    securityHeaders(),
  ],
  define: {
    "import.meta.env.VITE_SENTRY_RELEASE": JSON.stringify(process.env.CF_PAGES_COMMIT_SHA ?? ""),
  },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
});

function securityHeaders(): Plugin {
  return {
    name: "lume-security-headers",
    apply: "build",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "_headers",
        source: headersFor({
          apiUrl: process.env.VITE_API_URL,
          uploadOrigin: process.env.UPLOAD_ORIGIN,
          filesOrigin: process.env.FILES_ORIGIN,
          sentryDsn: process.env.VITE_SENTRY_DSN,
        }),
      });
    },
  };
}

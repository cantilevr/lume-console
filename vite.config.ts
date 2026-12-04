import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { headersFor } from "./build/headers.ts";

const apiProxy = {
  target: "http://localhost:8080",
  rewrite: (path: string) => path.replace(/^\/api/, ""),
};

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
    ...(process.env.E2E_HTTPS ? [basicSsl()] : []),
  ],
  define: {
    "import.meta.env.VITE_SENTRY_RELEASE": JSON.stringify(process.env.CF_PAGES_COMMIT_SHA ?? ""),
  },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  server: { proxy: { "/api": apiProxy } },
  preview: { proxy: { "/api": apiProxy } },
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

import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      testTimeout: 10_000,
      projects: [
        {
          extends: true,
          test: {
            name: "unit",
            environment: "jsdom",
            include: ["test/**/*.test.{ts,tsx}"],
            exclude: ["test/ui/**"],
            setupFiles: [
              "test/setup.ts",
              "test/setup-jsdom.ts",
              "test/setup-api.ts",
              "test/setup-i18n.ts",
            ],
          },
        },
        {
          extends: true,
          optimizeDeps: {
            include: [
              "@cantilevr/lume-api-client",
              "@hookform/resolvers/zod",
              "@sentry/react",
              "@tanstack/react-query",
              "@tanstack/react-router",
              "i18next-browser-languagedetector",
              "i18next",
              "libphonenumber-js",
              "next-themes",
              "react-dom/client",
              "react-hook-form",
              "react-i18next",
              "sonner",
              "zod",
            ],
          },
          test: {
            name: "ui",
            include: ["test/ui/**/*.test.{ts,tsx}"],
            setupFiles: ["test/setup.ts"],
            browser: {
              enabled: true,
              headless: true,
              provider: playwright(),
              instances: [{ browser: "chromium" }],
            },
          },
        },
      ],
    },
  }),
);

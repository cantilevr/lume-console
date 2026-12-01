import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: "unit",
            environment: "jsdom",
            include: ["test/**/*.test.{ts,tsx}"],
            exclude: ["test/ui/**", "test/eslint.config.test.ts", "test/fixtures/**"],
            setupFiles: ["test/setup.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "ui",
            include: ["test/ui/**/*.test.tsx"],
            setupFiles: ["test/setup.ts"],
            browser: {
              enabled: true,
              headless: true,
              provider: playwright(),
              instances: [{ browser: "chromium" }],
            },
          },
        },
        {
          test: {
            name: "lint",
            environment: "node",
            pool: "forks",
            include: ["test/eslint.config.test.ts"],
          },
        },
      ],
    },
  }),
);

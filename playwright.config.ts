import { defineConfig, devices } from "@playwright/test";
import { CONSOLE_URL as url } from "./e2e/support/services.ts";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: url, ignoreHTTPSErrors: true },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: "pnpm preview --port 4173 --strictPort",
    env: { E2E_HTTPS: "1" },
    url,
    ignoreHTTPSErrors: true,
    reuseExistingServer: !process.env.CI,
  },
});

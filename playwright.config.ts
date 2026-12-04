import { defineConfig, devices } from "@playwright/test";
import { consoleUrl as url } from "./e2e/support/services.ts";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: url },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: "pnpm preview --port 4173 --strictPort",
    url,
    reuseExistingServer: !process.env.CI,
  },
});

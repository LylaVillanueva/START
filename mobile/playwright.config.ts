import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser-e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:4173", trace: "retain-on-failure" },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"], browserName: "chromium" } },
    { name: "webkit-desktop", use: { ...devices["Desktop Safari"], browserName: "webkit" } },
    { name: "webkit-mobile-sized", use: { ...devices["iPhone 13"], browserName: "webkit" } },
  ],
});

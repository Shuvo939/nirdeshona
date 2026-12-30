import { defineConfig, devices } from "@playwright/test";

/*
 * End-to-end tests (Step 23). CI (.github/workflows/ci.yml) runs them on every pull request against a
 * production build (`next start`) and a throw-away Postgres seeded with `db:seed -- demo content`.
 * Locally: point DATABASE_URL at a test database (never production: e2e/global-setup.ts refuses),
 * build, `npm start`, then `npm run e2e`.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // As many as the runner has processors: 4 on a public repository, 2 on a private one.
  workers: process.env.CI ? "100%" : undefined,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: process.env.CI ? "on-first-retry" : "retain-on-failure", screenshot: "only-on-failure", locale: "bn-BD", timezoneId: "Asia/Dhaka" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
    // Phones: only the page sweep (layout overflow, errors) runs here.
    { name: "phone", testMatch: /pages\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } },
  ],
});

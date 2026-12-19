import { defineConfig, devices } from "@playwright/test";

/**
 * Browser and API tests. They start their own copy of the site (with its API) on port 3100 in
 * development mode, because only development mode returns the one-time login code in the API
 * response (`dev_otp`), which the tests need to sign in without a real SMS.
 * Needs a database: DATABASE_URL in backend/.env (local: `npm run db` at the repo root) or in the environment.
 */
const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT), NODE_ENV: "development" },
  },
});

import { resolve } from "path"

import { defineConfig, devices } from "@playwright/test"
import { config as loadEnv } from "dotenv"

// Local E2E: copy `.env.example` → `.env.local` with real Clerk dev keys + optional E2E user.
loadEnv({ path: resolve(process.cwd(), ".env.local") })

/**
 * Phase 1 E2E:
 *   pnpm exec playwright test
 *
 * Starts Next.js unless `reuseExistingServer` finds an existing dev server.
 * Placeholder Clerk keys will fail — use `sk_test_` / `pk_test_` from the Clerk dashboard.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  globalSetup: resolve(process.cwd(), "e2e/global-setup.ts"),
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["Pixel 5"] },
    },
  ],
  webServer: process.env.PLAYWRIGHT_NO_SERVER
    ? undefined
    : process.env.CI === "true"
      ? {
          command: "pnpm start",
          url: "http://127.0.0.1:3000",
          reuseExistingServer: false,
          timeout: 120_000,
        }
      : {
          command: "pnpm dev",
          url: "http://127.0.0.1:3000",
          reuseExistingServer: true,
          timeout: 120_000,
        },
})

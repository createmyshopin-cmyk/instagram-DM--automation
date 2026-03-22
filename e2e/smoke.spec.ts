import { expect, test } from "@playwright/test"

/**
 * Minimal checks for any deployed URL (local `pnpm start`, Vercel Preview, Production).
 * Phase 4 gate: app boots and public routes respond.
 */
test.describe("Deploy smoke", () => {
  test("marketing home renders", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { name: /The Curator/i })).toBeVisible()
  })

  test("GET /api/health", async ({ request }) => {
    const res = await request.get("/api/health")
    expect(res.ok()).toBeTruthy()
    const json = (await res.json()) as { ok: boolean }
    expect(json.ok).toBe(true)
  })
})

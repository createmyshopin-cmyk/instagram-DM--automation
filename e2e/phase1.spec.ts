import { clerk } from "@clerk/testing/playwright"
import { expect, test } from "@playwright/test"

test.describe("Phase 1 — public", () => {
  test("marketing home renders", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { name: /The Curator/i })).toBeVisible()
  })

  test("sign-in page loads Clerk", async ({ page }) => {
    await page.goto("/sign-in")
    await expect(page.locator("body")).toBeVisible()
  })

  test("GET /api/health", async ({ request }) => {
    const res = await request.get("/api/health")
    expect(res.ok()).toBeTruthy()
    const json = (await res.json()) as { ok: boolean }
    expect(json.ok).toBe(true)
  })
})

test.describe("Phase 1 — authenticated (requires .env.local + test user)", () => {
  test.beforeEach(() => {
    test.skip(
      !process.env.E2E_CLERK_USER_EMAIL || !process.env.E2E_CLERK_USER_PASSWORD,
      "Set E2E_CLERK_USER_EMAIL and E2E_CLERK_USER_PASSWORD for signed-in tests"
    )
    test.skip(
      !process.env.CLERK_SECRET_KEY?.startsWith("sk_test_"),
      "Use development Clerk keys (sk_test_) for signed-in tests"
    )
  })

  test("sign in → protected /app route shows dashboard shell", async ({ page }) => {
    await page.goto("/")
    await clerk.signIn({
      page,
      signInParams: {
        strategy: "password",
        identifier: process.env.E2E_CLERK_USER_EMAIL!,
        password: process.env.E2E_CLERK_USER_PASSWORD!,
      },
    })
    await page.goto("/app/new-workspace")
    await expect(page.getByText("The Curator").first()).toBeVisible()
    await expect(
      page.getByRole("heading", { name: /Workspace Settings/i })
    ).toBeVisible()
  })
})

test.describe("Phase 1 — mobile viewport", () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test("marketing home fits without horizontal scroll", async ({ page }) => {
    await page.goto("/")
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    const innerWidth = await page.evaluate(() => window.innerWidth)
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth + 1)
  })
})

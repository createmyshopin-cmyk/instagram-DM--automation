import { clerk } from "@clerk/testing/playwright"
import { expect, test } from "@playwright/test"

test.describe("Phase 2 — authenticated shell (requires .env.local + test user)", () => {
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

  test("dashboard home → automations → workspace (desktop)", async ({ page }) => {
    await page.goto("/")
    await clerk.signIn({
      page,
      signInParams: {
        strategy: "password",
        identifier: process.env.E2E_CLERK_USER_EMAIL!,
        password: process.env.E2E_CLERK_USER_PASSWORD!,
      },
    })
    await page.goto("/app/dashboard/home")
    await expect(page.getByTestId("dashboard-home")).toBeVisible()
    await page.getByTestId("nav-automations").click()
    await expect(page).toHaveURL(/\/app\/dashboard\/automations/)
    await expect(page.getByTestId("automations-page")).toBeVisible()
    await page.getByTestId("nav-workspace").click()
    await expect(page).toHaveURL(/\/app\/new-workspace/)
    await expect(page.getByTestId("workspace-settings")).toBeVisible()
  })
})

test.describe("Phase 2 — mobile shell", () => {
  test.use({ viewport: { width: 390, height: 844 } })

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

  test("mobile nav + search sheet", async ({ page }) => {
    await page.goto("/")
    await clerk.signIn({
      page,
      signInParams: {
        strategy: "password",
        identifier: process.env.E2E_CLERK_USER_EMAIL!,
        password: process.env.E2E_CLERK_USER_PASSWORD!,
      },
    })
    await page.goto("/app/dashboard/home")
    await expect(page.getByTestId("dashboard-home")).toBeVisible()
    await page.getByTestId("mobile-nav-automations").click()
    await expect(page.getByTestId("automations-page")).toBeVisible()
    await page.getByTestId("dashboard-search-trigger").click()
    await expect(page.getByTestId("dashboard-search-sheet")).toBeVisible()
    await page.getByTestId("mobile-nav-workspace").click()
    await expect(page.getByTestId("workspace-settings")).toBeVisible()
  })
})

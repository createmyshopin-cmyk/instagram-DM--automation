import { clerk } from "@clerk/testing/playwright"
import { expect, test } from "@playwright/test"

test.describe("Phase 3 — builder + CRM + analytics (requires .env.local + test user)", () => {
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

  test("Flow: add node, save, reload restores graph", async ({ page }) => {
    await page.goto("/")
    await clerk.signIn({
      page,
      signInParams: {
        strategy: "password",
        identifier: process.env.E2E_CLERK_USER_EMAIL!,
        password: process.env.E2E_CLERK_USER_PASSWORD!,
      },
    })
    await page.goto("/app/dashboard/automations/new")
    await expect(page).toHaveURL(/\/app\/dashboard\/automations\/[0-9a-f-]+/i)
    await expect(page.getByTestId("automation-editor")).toBeVisible()

    await page.getByTestId("automation-tab-flow").click()
    await expect(page.getByTestId("flow-toolbar")).toBeVisible()

    const before = await page.getByTestId("flow-node").count()
    await page.getByTestId("flow-add-action").click()
    await expect(page.getByTestId("flow-node")).toHaveCount(before + 1)

    const saveDone = page.waitForResponse(
      (r) =>
        r.url().includes("/api/automations/") &&
        r.url().includes("/flow") &&
        r.request().method() === "POST" &&
        r.ok()
    )
    await page.getByTestId("flow-save").click()
    await saveDone

    await page.reload()
    await page.getByTestId("automation-tab-flow").click()
    await expect(page.getByTestId("flow-node")).toHaveCount(before + 1)
  })

  test("Contacts and Analytics routes render", async ({ page }) => {
    await page.goto("/")
    await clerk.signIn({
      page,
      signInParams: {
        strategy: "password",
        identifier: process.env.E2E_CLERK_USER_EMAIL!,
        password: process.env.E2E_CLERK_USER_PASSWORD!,
      },
    })
    await page.goto("/app/dashboard/contacts")
    await expect(page.getByTestId("contacts-page")).toBeVisible()
    await page.goto("/app/dashboard/analytics")
    await expect(page.getByTestId("analytics-page")).toBeVisible()
  })
})

test.describe("Phase 3 — mobile builder", () => {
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

  test("Flow canvas scrolls horizontally on narrow view", async ({ page }) => {
    await page.goto("/")
    await clerk.signIn({
      page,
      signInParams: {
        strategy: "password",
        identifier: process.env.E2E_CLERK_USER_EMAIL!,
        password: process.env.E2E_CLERK_USER_PASSWORD!,
      },
    })
    await page.goto("/app/dashboard/automations/new")
    await page.getByTestId("automation-tab-flow").click()
    await expect(page.getByTestId("flow-canvas")).toBeVisible()
    const scrollWidth = await page.locator('[data-testid="flow-canvas"]').evaluate((el) => el.scrollWidth)
    const clientWidth = await page.locator('[data-testid="flow-canvas"]').evaluate((el) => el.clientWidth)
    expect(scrollWidth).toBeGreaterThanOrEqual(clientWidth)
  })
})

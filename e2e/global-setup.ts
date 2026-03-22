import { clerkSetup } from "@clerk/testing/playwright"

/**
 * Fetches Clerk testing token (dev instances only). Requires `sk_test_` secret.
 * Loaded after dotenv in `playwright.config.ts`.
 */
export default async function globalSetup() {
  if (process.env.CI === "true") {
    console.warn("[e2e] Skipping clerkSetup in CI (smoke tests do not require it).")
    return
  }
  const sk = process.env.CLERK_SECRET_KEY
  if (!sk?.startsWith("sk_test_") || sk === "sk_test_ci") {
    console.warn(
      "[e2e] Skipping clerkSetup: CLERK_SECRET_KEY must be a real Clerk development key (sk_test_...)."
    )
    return
  }
  await clerkSetup()
}

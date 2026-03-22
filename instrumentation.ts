/**
 * Runs once when the Node server starts (not in Edge middleware).
 * Helps catch missing Clerk env before you wonder why the app throws at runtime.
 */
export async function register() {
  const pk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()
  if (!pk) {
    if (process.env.NODE_ENV === "development") {
      console.error(
        "\n[Clerk] Missing NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.\n" +
          "  → Copy .env.example to .env.local\n" +
          "  → dashboard.clerk.com → API Keys → copy Publishable key (starts with pk_test_)\n" +
          "  → Restart: pnpm dev\n"
      )
    }
    return
  }
  if (!pk.startsWith("pk_test_") && !pk.startsWith("pk_live_")) {
    console.warn(
      "[Clerk] NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY should start with pk_test_ or pk_live_ (check for typos or extra quotes)."
    )
  }
}

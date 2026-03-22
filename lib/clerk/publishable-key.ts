import { isPublishableKey } from "@clerk/shared/keys"

/**
 * Resolves and validates `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` the same way `@clerk/shared` does.
 * Catches typos, stray quotes, and truncated keys before ClerkProvider throws a generic runtime error.
 */
export function getClerkPublishableKeyFromEnv(): string {
  const raw = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()
  if (!raw) {
    throw new Error(
      "Missing NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY. Add it to .env.local (same folder as package.json), then restart the dev server."
    )
  }
  if (!isPublishableKey(raw)) {
    throw new Error(
      "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is not a valid Clerk publishable key. Copy pk_test_… / pk_live_… from Clerk Dashboard → API Keys (same app as CLERK_SECRET_KEY), with no quotes or spaces. " +
        "If .env.local is already correct, check for a shell or Windows system env var with the same name — Next.js will not override an existing process.env value, so a stale value (e.g. pk_test_ci) can override .env.local. Remove it or run: Remove-Item Env:NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY (PowerShell) before pnpm dev."
    )
  }
  return raw
}

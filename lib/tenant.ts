import { ORG_ID_CLAIM } from "@/lib/supabase/jwt"

/**
 * Returns a filter object for Supabase `.eq()` when scoping by org.
 * Prefer this over string literals so refactors stay consistent.
 */
export function orgScope(orgId: string) {
  return { column: "organization_id" as const, value: orgId }
}

/**
 * Asserts an org id is present (throws if null/undefined/empty).
 * Use in server actions after `auth()` when tenant context is required.
 */
export function assertOrgId(
  orgId: string | null | undefined
): asserts orgId is string {
  if (!orgId || orgId.trim() === "") {
    throw new Error("Missing organization context")
  }
}

/**
 * Documented claim name for logs and debugging (matches RLS SQL).
 */
export function orgClaimName() {
  return ORG_ID_CLAIM
}

/**
 * Clerk → Supabase JWT integration: the Supabase client must send a Clerk session token
 * minted with a JWT template whose name matches `getToken({ template: "supabase" })`.
 *
 * In that template, include a custom claim **`org_id`** (string) equal to the active
 * Clerk organization id (`org_...`). RLS policies in `supabase/migrations/` use:
 *
 *   (auth.jwt() ->> 'org_id')
 *
 * Keep this constant in sync with SQL and Clerk dashboard.
 */
export const CLERK_SUPABASE_JWT_TEMPLATE = "supabase" as const

/** JWT claim name read by Postgres RLS (`auth.jwt() ->> 'org_id'`). */
export const ORG_ID_CLAIM = "org_id" as const

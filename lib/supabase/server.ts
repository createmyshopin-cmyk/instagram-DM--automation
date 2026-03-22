import { auth } from "@clerk/nextjs/server"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"

import { CLERK_SUPABASE_JWT_TEMPLATE } from "@/lib/supabase/jwt"

/**
 * Supabase client scoped to the signed-in Clerk user JWT (see `CLERK_SUPABASE_JWT_TEMPLATE`).
 * RLS uses claim `org_id` — configure the Clerk JWT template accordingly.
 */
export async function createClerkSupabaseClient(): Promise<SupabaseClient> {
  const { getToken } = await auth()
  const token = await getToken({ template: CLERK_SUPABASE_JWT_TEMPLATE })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY")
  }

  return createClient(url, anon, {
    global: {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  })
}

/**
 * Service role — server-only. Always pair with `organization_id = orgId` from `auth()`.
 */
export function createServiceSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error("Missing Supabase service role configuration")
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

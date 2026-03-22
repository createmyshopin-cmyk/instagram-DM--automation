import { NextRequest, NextResponse } from "next/server"

import { createServiceSupabaseClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const secret = req.headers.get("authorization")
  const expected = process.env.CRON_SECRET
  if (!expected || secret !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const sb = createServiceSupabaseClient()
  const { data: accounts } = await sb
    .from("instagram_accounts")
    .select("id, token_expiry")
    .eq("status", "connected")
    .limit(50)

  const soon = Date.now() + 7 * 24 * 60 * 60 * 1000
  const due =
    accounts?.filter((a) => {
      if (!a.token_expiry) {
        return false
      }
      return new Date(a.token_expiry).getTime() < soon
    }) ?? []

  return NextResponse.json({
    ok: true,
    checked: accounts?.length ?? 0,
    needs_refresh: due.length,
  })
}

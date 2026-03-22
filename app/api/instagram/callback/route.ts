import { auth } from "@clerk/nextjs/server"
import { NextRequest, NextResponse } from "next/server"

import {
  exchangeForLongLivedUserToken,
  fetchInstagramBusinessAccountId,
  fetchUserPages,
} from "@/lib/meta/graph"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.redirect(new URL("/sign-in", req.url))
  }

  const code = req.nextUrl.searchParams.get("code")
  const state = req.nextUrl.searchParams.get("state")
  const error = req.nextUrl.searchParams.get("error")

  if (error || !code || !state) {
    return NextResponse.redirect(new URL("/app/dashboard/settings?ig=error", req.url))
  }

  let parsed: { orgId: string; userId: string; ts: number }
  try {
    parsed = JSON.parse(Buffer.from(state, "base64url").toString("utf8"))
  } catch {
    return NextResponse.redirect(new URL("/app/dashboard/settings?ig=invalid_state", req.url))
  }

  if (parsed.userId !== userId) {
    return NextResponse.redirect(new URL("/app/dashboard/settings?ig=user_mismatch", req.url))
  }

  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  if (!appId || !appSecret) {
    return NextResponse.json({ error: "Meta app not configured" }, { status: 500 })
  }

  const redirectUri = `${baseUrl.replace(/\/$/, "")}/api/instagram/callback`
  const tokenUrl = new URL("https://graph.facebook.com/v21.0/oauth/access_token")
  tokenUrl.searchParams.set("client_id", appId)
  tokenUrl.searchParams.set("client_secret", appSecret)
  tokenUrl.searchParams.set("redirect_uri", redirectUri)
  tokenUrl.searchParams.set("code", code)

  const tokenRes = await fetch(tokenUrl.toString())
  const tokenJson = (await tokenRes.json()) as {
    access_token?: string
    expires_in?: number
    error?: { message: string }
  }

  if (!tokenJson.access_token) {
    return NextResponse.redirect(new URL("/app/dashboard/settings?ig=token_error", req.url))
  }

  const longLived = await exchangeForLongLivedUserToken(tokenJson.access_token, appId, appSecret)
  const userToken = longLived?.access_token ?? tokenJson.access_token
  const userExpiry =
    longLived?.expires_in != null
      ? new Date(Date.now() + longLived.expires_in * 1000).toISOString()
      : tokenJson.expires_in != null
        ? new Date(Date.now() + tokenJson.expires_in * 1000).toISOString()
        : null

  const pages = await fetchUserPages(userToken)
  if (pages.length === 0) {
    return NextResponse.redirect(new URL("/app/dashboard/settings?ig=no_pages", req.url))
  }

  const page = pages[0]
  const ig = await fetchInstagramBusinessAccountId(page.id, page.access_token)

  const sb = createServiceSupabaseClient()
  const { data: existing } = await sb
    .from("instagram_accounts")
    .select("id")
    .eq("organization_id", parsed.orgId)
    .maybeSingle()

  const row = {
    organization_id: parsed.orgId,
    page_id: page.id,
    instagram_user_id: ig.igUserId,
    access_token: page.access_token,
    token_expiry: userExpiry,
    status: ig.igUserId ? "connected" : "connected_no_ig",
    updated_at: new Date().toISOString(),
  }

  if (existing?.id) {
    await sb.from("instagram_accounts").update(row).eq("id", existing.id)
  } else {
    await sb.from("instagram_accounts").insert(row)
  }

  const qs = ig.igUserId ? "ig=connected" : "ig=connected_no_ig"
  return NextResponse.redirect(new URL(`/app/dashboard/settings?${qs}`, req.url))
}

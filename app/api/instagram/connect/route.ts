import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"

const SCOPES = [
  "instagram_basic",
  "instagram_manage_messages",
  "pages_show_list",
  "pages_messaging",
].join(",")

export async function GET() {
  const { userId, orgId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!orgId) {
    return NextResponse.json({ error: "No active organization" }, { status: 400 })
  }

  const appId = process.env.META_APP_ID
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  if (!appId) {
    return NextResponse.json({ error: "META_APP_ID not configured" }, { status: 500 })
  }

  const redirectUri = `${baseUrl.replace(/\/$/, "")}/api/instagram/callback`
  const state = Buffer.from(
    JSON.stringify({ orgId, userId, ts: Date.now() }),
    "utf8"
  ).toString("base64url")

  const url = new URL("https://www.facebook.com/v21.0/dialog/oauth")
  url.searchParams.set("client_id", appId)
  url.searchParams.set("redirect_uri", redirectUri)
  url.searchParams.set("state", state)
  url.searchParams.set("scope", SCOPES)
  url.searchParams.set("response_type", "code")

  return NextResponse.redirect(url.toString())
}

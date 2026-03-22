import crypto from "crypto"
import { NextRequest, NextResponse } from "next/server"

import { runAutomationsForOrgEvent } from "@/lib/automation/runner"
import { extractPageIdFromPayload } from "@/lib/meta/parse-webhook"
import { verifyMetaSignature } from "@/lib/meta/verify-signature"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("hub.mode")
  const verifyToken = req.nextUrl.searchParams.get("hub.verify_token")
  const challenge = req.nextUrl.searchParams.get("hub.challenge")
  const expected = process.env.META_WEBHOOK_VERIFY_TOKEN

  if (mode === "subscribe" && verifyToken && expected && verifyToken === expected) {
    return new Response(challenge ?? "", { status: 200 })
  }
  return new Response("Forbidden", { status: 403 })
}

export async function POST(req: NextRequest) {
  const secret = process.env.META_APP_SECRET ?? process.env.META_WEBHOOK_SECRET
  if (!secret) {
    return NextResponse.json({ error: "Meta secret not configured" }, { status: 500 })
  }

  const raw = await req.text()
  const sig = req.headers.get("x-hub-signature-256")
  if (!verifyMetaSignature(raw, sig, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  }

  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(raw) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const sb = createServiceSupabaseClient()
  const deliveryId = req.headers.get("x-hub-delivery-id") ?? crypto.randomUUID()
  const pageId = extractPageIdFromPayload(payload)

  let organizationId: string | null = null
  if (pageId) {
    const { data: account } = await sb
      .from("instagram_accounts")
      .select("organization_id")
      .eq("page_id", pageId)
      .maybeSingle()
    organizationId = account?.organization_id ?? null
  }

  const { data: inserted, error } = await sb
    .from("webhook_events")
    .insert({
      id: deliveryId,
      source: "meta",
      organization_id: organizationId,
      payload,
    })
    .select("id")
    .maybeSingle()

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ received: true, duplicate: true })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (inserted?.id && organizationId) {
    await runAutomationsForOrgEvent(organizationId, deliveryId)
  }

  return NextResponse.json({ received: true })
}

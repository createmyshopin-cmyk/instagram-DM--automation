import { headers } from "next/headers"
import { Webhook } from "svix"

import { createServiceSupabaseClient } from "@/lib/supabase/server"

type ClerkOrgEvent = {
  type: string
  data: {
    id?: string
    name?: string
    slug?: string
    image_url?: string
    public_metadata?: Record<string, unknown>
  }
}

type ClerkUserEvent = {
  type: string
  data: {
    id?: string
    email_addresses?: { email_address: string }[]
    first_name?: string
    last_name?: string
    image_url?: string
  }
}

type ClerkMembershipEvent = {
  type: string
  data: {
    id?: string
    organization?: { id: string; name?: string; slug?: string; image_url?: string }
    public_user_data?: { user_id: string }
    role?: string
  }
}

export async function POST(req: Request) {
  const secret = process.env.CLERK_WEBHOOK_SECRET
  if (!secret) {
    return new Response("CLERK_WEBHOOK_SECRET not configured", { status: 500 })
  }

  const h = await headers()
  const svixId = h.get("svix-id")
  const svixTimestamp = h.get("svix-timestamp")
  const svixSignature = h.get("svix-signature")
  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response("Missing Svix headers", { status: 400 })
  }

  const payload = await req.text()
  const wh = new Webhook(secret)
  let evt: ClerkOrgEvent | ClerkUserEvent | ClerkMembershipEvent
  try {
    evt = wh.verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ClerkOrgEvent | ClerkUserEvent | ClerkMembershipEvent
  } catch {
    return new Response("Invalid signature", { status: 400 })
  }

  const supabase = createServiceSupabaseClient()

  try {
    switch (evt.type) {
      case "organization.created":
      case "organization.updated": {
        const d = evt as ClerkOrgEvent
        const id = d.data.id
        if (!id) break
        await supabase.from("organizations").upsert(
          {
            id,
            name: d.data.name ?? "Workspace",
            slug: d.data.slug ?? null,
            image_url: d.data.image_url ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        )
        break
      }
      case "user.created":
      case "user.updated": {
        const d = evt as ClerkUserEvent
        const id = d.data.id
        if (!id) break
        const email = d.data.email_addresses?.[0]?.email_address ?? null
        await supabase.from("users").upsert(
          {
            clerk_user_id: id,
            email,
            first_name: d.data.first_name ?? null,
            last_name: d.data.last_name ?? null,
            image_url: d.data.image_url ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "clerk_user_id" }
        )
        break
      }
      case "organizationMembership.created":
      case "organizationMembership.updated": {
        const d = evt as ClerkMembershipEvent
        const orgId = d.data.organization?.id
        const userId = d.data.public_user_data?.user_id
        if (!orgId || !userId) break
        await supabase.from("organizations").upsert(
          {
            id: orgId,
            name: d.data.organization?.name ?? "Workspace",
            slug: d.data.organization?.slug ?? null,
            image_url: d.data.organization?.image_url ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        )
        await supabase.from("organization_members").upsert(
          {
            organization_id: orgId,
            clerk_user_id: userId,
            role: d.data.role ?? "org:member",
          },
          { onConflict: "organization_id,clerk_user_id", ignoreDuplicates: false }
        )
        break
      }
      case "organizationMembership.deleted": {
        const d = evt as ClerkMembershipEvent
        const orgId = d.data.organization?.id
        const userId = d.data.public_user_data?.user_id
        if (!orgId || !userId) break
        await supabase
          .from("organization_members")
          .delete()
          .eq("organization_id", orgId)
          .eq("clerk_user_id", userId)
        break
      }
      default:
        break
    }
  } catch (e) {
    console.error("[clerk webhook]", e)
    return new Response("Sync failed", { status: 500 })
  }

  return new Response("ok", { status: 200 })
}

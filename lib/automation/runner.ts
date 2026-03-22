import { automationRunMeta, idempotencyMetaFilter } from "@/lib/automation/run-meta"
import { getOrgRateLimiter } from "@/lib/rate-limit"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

export type RunAutomationInput = {
  organizationId: string
  automationId: string
  /** Webhook delivery id or other idempotency key */
  eventId?: string
}

/**
 * Shared automation execution used by `/api/automation/run` and Meta webhooks.
 * Persists a message row and respects org rate limits when Upstash is configured.
 */
export async function executeAutomationRun(input: RunAutomationInput) {
  const { organizationId, automationId, eventId } = input

  const limiter = getOrgRateLimiter()
  if (limiter) {
    const { success } = await limiter.limit(organizationId)
    if (!success) {
      return { ok: false as const, reason: "rate_limited" as const }
    }
  }

  const sb = createServiceSupabaseClient()

  if (eventId) {
    const { data: existing } = await sb
      .from("messages")
      .select("id")
      .eq("organization_id", organizationId)
      .contains("meta", idempotencyMetaFilter(automationId, eventId))
      .maybeSingle()
    if (existing) {
      return { ok: true as const, duplicate: true as const }
    }
  }

  const { error } = await sb.from("messages").insert({
    organization_id: organizationId,
    direction: "outbound",
    body: `Automation run queued (${automationId})`,
    meta: automationRunMeta(automationId, eventId),
  })

  if (error) {
    return { ok: false as const, reason: "db_error" as const, message: error.message }
  }

  return { ok: true as const, queued: true as const }
}

export async function runAutomationsForOrgEvent(organizationId: string, deliveryId: string) {
  const sb = createServiceSupabaseClient()
  const { data: automations } = await sb
    .from("automations")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("status", "active")
    .limit(25)

  const results: Awaited<ReturnType<typeof executeAutomationRun>>[] = []
  for (const row of automations ?? []) {
    const r = await executeAutomationRun({
      organizationId,
      automationId: row.id,
      eventId: deliveryId,
    })
    results.push(r)
  }
  return results
}

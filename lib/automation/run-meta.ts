/**
 * JSON stored on `messages.meta` for automation runs — used for idempotent deduplication.
 */
export function automationRunMeta(automationId: string, eventId?: string) {
  return {
    automation_id: automationId,
    delivery_id: eventId ?? null,
    source: "automation_runner" as const,
  }
}

/** Subset passed to Supabase `.contains("meta", …)` for duplicate detection. */
export function idempotencyMetaFilter(automationId: string, eventId: string) {
  return { delivery_id: eventId, automation_id: automationId }
}

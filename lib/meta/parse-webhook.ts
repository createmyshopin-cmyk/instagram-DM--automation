/**
 * Meta / Instagram webhooks send `entry[].id` as the Page ID for page/messaging payloads.
 */
export function extractPageIdFromPayload(payload: Record<string, unknown>): string | null {
  const entry = payload.entry
  if (!Array.isArray(entry) || entry.length === 0) {
    return null
  }
  const first = entry[0] as Record<string, unknown>
  if (typeof first.id === "string" && first.id.length > 0) {
    return first.id
  }
  return null
}

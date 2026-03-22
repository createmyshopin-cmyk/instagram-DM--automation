import { describe, expect, it } from "vitest"

import { automationRunMeta, idempotencyMetaFilter } from "@/lib/automation/run-meta"

describe("automationRunMeta", () => {
  it("includes automation id and source", () => {
    const m = automationRunMeta("a1b2c3d4-e5f6-7890-abcd-ef1234567890", "del-1")
    expect(m.automation_id).toBe("a1b2c3d4-e5f6-7890-abcd-ef1234567890")
    expect(m.delivery_id).toBe("del-1")
    expect(m.source).toBe("automation_runner")
  })

  it("uses null delivery when event omitted", () => {
    const m = automationRunMeta("a1b2c3d4-e5f6-7890-abcd-ef1234567890")
    expect(m.delivery_id).toBeNull()
  })
})

describe("idempotencyMetaFilter", () => {
  it("matches fields used for duplicate lookup", () => {
    expect(idempotencyMetaFilter("auto-1", "evt-2")).toEqual({
      delivery_id: "evt-2",
      automation_id: "auto-1",
    })
  })
})

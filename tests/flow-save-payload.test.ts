import { describe, expect, it } from "vitest"

import { saveFlowBodySchema } from "@/lib/flow-schema"

describe("saveFlowBodySchema", () => {
  it("accepts a minimal valid graph", () => {
    const n1 = "550e8400-e29b-41d4-a716-446655440001"
    const n2 = "550e8400-e29b-41d4-a716-446655440002"
    const e1 = "6ba7b810-9dad-11d1-80b4-00c04fd430c8"
    const parsed = saveFlowBodySchema.safeParse({
      nodes: [
        {
          id: n1,
          type: "trigger",
          position: { x: 0, y: 0 },
          data: { label: "T", description: "" },
        },
        {
          id: n2,
          type: "action",
          position: { x: 100, y: 0 },
          data: { label: "A", description: "" },
        },
      ],
      edges: [
        {
          id: e1,
          source: n1,
          target: n2,
          sourceHandle: null,
          targetHandle: null,
        },
      ],
    })
    expect(parsed.success).toBe(true)
  })

  it("rejects invalid uuid", () => {
    const parsed = saveFlowBodySchema.safeParse({
      nodes: [
        {
          id: "not-a-uuid",
          type: "trigger",
          position: { x: 0, y: 0 },
        },
      ],
      edges: [],
    })
    expect(parsed.success).toBe(false)
  })
})

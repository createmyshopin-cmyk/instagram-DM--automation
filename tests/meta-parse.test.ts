import { describe, expect, it } from "vitest"

import { extractPageIdFromPayload } from "@/lib/meta/parse-webhook"

describe("extractPageIdFromPayload", () => {
  it("reads entry[0].id", () => {
    const id = extractPageIdFromPayload({
      object: "page",
      entry: [{ id: "123456789", time: 1 }],
    })
    expect(id).toBe("123456789")
  })

  it("returns null when entry missing", () => {
    expect(extractPageIdFromPayload({ object: "page" })).toBeNull()
  })
})

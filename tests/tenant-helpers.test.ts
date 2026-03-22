import { describe, expect, it } from "vitest"

import { assertOrgId, orgClaimName, orgScope } from "@/lib/tenant"

describe("tenant helpers", () => {
  it("orgScope returns organization_id filter", () => {
    expect(orgScope("org_abc")).toEqual({
      column: "organization_id",
      value: "org_abc",
    })
  })

  it("assertOrgId passes for non-empty string", () => {
    expect(() => assertOrgId("org_x")).not.toThrow()
  })

  it("assertOrgId throws when missing", () => {
    expect(() => assertOrgId(null)).toThrow(/Missing organization context/)
    expect(() => assertOrgId(undefined)).toThrow(/Missing organization context/)
    expect(() => assertOrgId("")).toThrow(/Missing organization context/)
  })

  it("orgClaimName matches RLS SQL", () => {
    expect(orgClaimName()).toBe("org_id")
  })
})

import crypto from "crypto"
import { describe, expect, it } from "vitest"

import { verifyMetaSignature } from "@/lib/meta/verify-signature"

describe("Meta HMAC verification", () => {
  it("accepts valid signature", () => {
    const secret = "test-secret"
    const raw = '{"hello":"world"}'
    const sig =
      "sha256=" + crypto.createHmac("sha256", secret).update(raw, "utf8").digest("hex")
    expect(verifyMetaSignature(raw, sig, secret)).toBe(true)
  })

  it("rejects tampered body", () => {
    const secret = "test-secret"
    const raw = '{"hello":"world"}'
    const sig =
      "sha256=" + crypto.createHmac("sha256", secret).update(raw, "utf8").digest("hex")
    expect(verifyMetaSignature(raw + " ", sig, secret)).toBe(false)
  })
})

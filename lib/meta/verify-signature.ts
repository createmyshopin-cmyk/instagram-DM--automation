import crypto from "crypto"

export function verifyMetaSignature(rawBody: string, signature: string | null, secret: string) {
  if (!signature?.startsWith("sha256=")) {
    return false
  }
  const expected =
    "sha256=" + crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

import crypto from "crypto"
import { NextRequest, NextResponse } from "next/server"

import { executeAutomationRun } from "@/lib/automation/runner"

const INTERNAL_HEADER = "x-automation-secret"

export async function POST(req: NextRequest) {
  const secret = process.env.AUTOMATION_RUN_SECRET
  if (!secret) {
    return NextResponse.json({ error: "AUTOMATION_RUN_SECRET not set" }, { status: 500 })
  }

  const provided = req.headers.get(INTERNAL_HEADER)
  const a = Buffer.from(provided ?? "", "utf8")
  const b = Buffer.from(secret, "utf8")
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = (await req.json()) as {
    organization_id?: string
    automation_id?: string
    event_id?: string
  }

  if (!body.organization_id || !body.automation_id) {
    return NextResponse.json({ error: "organization_id and automation_id required" }, { status: 400 })
  }

  const result = await executeAutomationRun({
    organizationId: body.organization_id,
    automationId: body.automation_id,
    eventId: body.event_id,
  })

  if (!result.ok) {
    if (result.reason === "rate_limited") {
      return NextResponse.json({ error: "Rate limited" }, { status: 429 })
    }
    return NextResponse.json(
      { error: "message" in result ? result.message : "Run failed" },
      { status: 500 }
    )
  }

  return NextResponse.json({
    ok: true,
    duplicate: "duplicate" in result && result.duplicate === true,
    queued: "queued" in result && result.queued === true,
    automation_id: body.automation_id,
    organization_id: body.organization_id,
  })
}

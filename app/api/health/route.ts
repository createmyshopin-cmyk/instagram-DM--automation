import { NextResponse } from "next/server"

/** Public health check for smoke tests (Vercel Preview, load balancers). */
export async function GET() {
  return NextResponse.json({ ok: true, phase: 1 })
}

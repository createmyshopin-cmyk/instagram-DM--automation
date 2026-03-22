import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"

import { saveFlowBodySchema } from "@/lib/flow-schema"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

async function assertAutomationOrg(automationId: string, orgId: string) {
  const sb = createServiceSupabaseClient()
  const { data, error } = await sb
    .from("automations")
    .select("id")
    .eq("id", automationId)
    .eq("organization_id", orgId)
    .maybeSingle()
  if (error) throw error
  return !!data
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { orgId } = await auth()
  if (!orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id } = await ctx.params
  const ok = await assertAutomationOrg(id, orgId)
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const sb = createServiceSupabaseClient()
  const [{ data: nodeRows }, { data: edgeRows }] = await Promise.all([
    sb.from("automation_nodes").select("*").eq("automation_id", id),
    sb.from("automation_edges").select("*").eq("automation_id", id),
  ])

  const nodes = (nodeRows ?? []).map((n) => {
    const config =
      typeof n.config_json === "object" && n.config_json !== null
        ? (n.config_json as Record<string, unknown>)
        : {}
    const label =
      typeof config.label === "string" && config.label.length > 0 ? config.label : n.type
    const description = typeof config.description === "string" ? config.description : ""
    return {
      id: n.id,
      type: n.type,
      position: { x: n.position_x, y: n.position_y },
      data: { ...config, label, description },
    }
  })

  const edges = (edgeRows ?? []).map((e) => ({
    id: e.id,
    source: e.source_node_id,
    target: e.target_node_id,
    sourceHandle: e.source_handle,
    targetHandle: e.target_handle,
  }))

  return NextResponse.json({ nodes, edges })
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { orgId } = await auth()
  if (!orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { id: automationId } = await ctx.params
  const ok = await assertAutomationOrg(automationId, orgId)
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const json = await req.json()
  const parsed = saveFlowBodySchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { nodes, edges } = parsed.data
  const sb = createServiceSupabaseClient()

  const { error } = await sb.rpc("save_automation_flow", {
    p_automation_id: automationId,
    p_org_id: orgId,
    p_nodes: nodes,
    p_edges: edges,
  })

  if (error) {
    const msg = error.message ?? ""
    if (msg.includes("automation_not_found")) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    return NextResponse.json({ error: msg }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}

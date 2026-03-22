"use server"

import { randomUUID } from "crypto"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"

import { createServiceSupabaseClient } from "@/lib/supabase/server"

export async function archiveAutomation(automationId: string) {
  const { orgId } = await auth()
  if (!orgId) {
    throw new Error("Unauthorized")
  }
  const sb = createServiceSupabaseClient()
  const { error } = await sb
    .from("automations")
    .update({ status: "archived", updated_at: new Date().toISOString() })
    .eq("id", automationId)
    .eq("organization_id", orgId)
  if (error) {
    throw new Error(error.message)
  }
  revalidatePath("/app/dashboard/automations")
}

export async function duplicateAutomation(automationId: string) {
  const { orgId } = await auth()
  if (!orgId) {
    throw new Error("Unauthorized")
  }
  const sb = createServiceSupabaseClient()

  const { data: auto, error: autoErr } = await sb
    .from("automations")
    .select("*")
    .eq("id", automationId)
    .eq("organization_id", orgId)
    .maybeSingle()

  if (autoErr || !auto) {
    throw new Error(autoErr?.message ?? "Automation not found")
  }

  const { data: newRow, error: insErr } = await sb
    .from("automations")
    .insert({
      organization_id: orgId,
      name: `Copy of ${auto.name}`,
      trigger_type: auto.trigger_type,
      status: "draft",
      viewport_json: auto.viewport_json,
    })
    .select("id")
    .single()

  if (insErr || !newRow) {
    throw new Error(insErr?.message ?? "Could not duplicate")
  }

  const newAutomationId = newRow.id as string

  const { data: nodes } = await sb
    .from("automation_nodes")
    .select("*")
    .eq("automation_id", automationId)
    .eq("organization_id", orgId)

  const { data: edges } = await sb
    .from("automation_edges")
    .select("*")
    .eq("automation_id", automationId)
    .eq("organization_id", orgId)

  const idMap = new Map<string, string>()
  for (const n of nodes ?? []) {
    idMap.set(n.id, randomUUID())
  }

  for (const n of nodes ?? []) {
    const newId = idMap.get(n.id)!
    await sb.from("automation_nodes").insert({
      id: newId,
      automation_id: newAutomationId,
      organization_id: orgId,
      type: n.type,
      config_json: n.config_json,
      position_x: n.position_x,
      position_y: n.position_y,
    })
  }

  for (const e of edges ?? []) {
    const src = idMap.get(e.source_node_id)
    const tgt = idMap.get(e.target_node_id)
    if (!src || !tgt) {
      continue
    }
    await sb.from("automation_edges").insert({
      id: randomUUID(),
      automation_id: newAutomationId,
      organization_id: orgId,
      source_node_id: src,
      target_node_id: tgt,
      source_handle: e.source_handle,
      target_handle: e.target_handle,
      metadata_json: e.metadata_json,
    })
  }

  revalidatePath("/app/dashboard/automations")
  return newAutomationId
}

export async function publishAutomation(automationId: string) {
  const { orgId } = await auth()
  if (!orgId) {
    throw new Error("Unauthorized")
  }
  const sb = createServiceSupabaseClient()
  const { error } = await sb
    .from("automations")
    .update({
      status: "active",
      published_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", automationId)
    .eq("organization_id", orgId)
  if (error) {
    throw new Error(error.message)
  }
  revalidatePath("/app/dashboard/automations")
  revalidatePath(`/app/dashboard/automations/${automationId}`)
}

export async function saveAutomationDraft(automationId: string) {
  const { orgId } = await auth()
  if (!orgId) {
    throw new Error("Unauthorized")
  }
  const sb = createServiceSupabaseClient()
  const { error } = await sb
    .from("automations")
    .update({
      status: "draft",
      updated_at: new Date().toISOString(),
    })
    .eq("id", automationId)
    .eq("organization_id", orgId)
  if (error) {
    throw new Error(error.message)
  }
  revalidatePath(`/app/dashboard/automations/${automationId}`)
}

import { notFound } from "next/navigation"

import { AutomationEditor } from "@/components/automation-builder/automation-editor"
import { requireOrgId } from "@/lib/org"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

export default async function AutomationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const orgId = await requireOrgId()
  const { id } = await params
  const sb = createServiceSupabaseClient()
  const { data, error } = await sb
    .from("automations")
    .select("id,name,status")
    .eq("id", id)
    .eq("organization_id", orgId)
    .maybeSingle()

  if (error || !data) {
    notFound()
  }

  return <AutomationEditor key={data.id} automation={data} />
}

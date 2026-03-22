import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"

import { createServiceSupabaseClient } from "@/lib/supabase/server"

export default async function NewAutomationPage() {
  const { userId, orgId } = await auth()
  if (!userId) {
    redirect("/sign-in")
  }
  if (!orgId) {
    redirect("/app/new-workspace")
  }

  const sb = createServiceSupabaseClient()
  const { data, error } = await sb
    .from("automations")
    .insert({
      organization_id: orgId,
      name: "Untitled automation",
      trigger_type: "comment",
      status: "draft",
    })
    .select("id")
    .single()

  if (error || !data) {
    throw error ?? new Error("Could not create automation")
  }

  redirect(`/app/dashboard/automations/${data.id}`)
}

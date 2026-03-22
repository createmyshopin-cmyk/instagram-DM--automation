import { auth } from "@clerk/nextjs/server"

import { WorkspaceSettings } from "@/components/workspace/workspace-settings"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

export default async function NewWorkspacePage() {
  const { orgId } = await auth()

  let usage = { automationCount: 0, instagramAccountCount: 0 }
  if (orgId) {
    const sb = createServiceSupabaseClient()
    const [a, ig] = await Promise.all([
      sb
        .from("automations")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", orgId),
      sb
        .from("instagram_accounts")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", orgId),
    ])
    usage = {
      automationCount: a.count ?? 0,
      instagramAccountCount: ig.count ?? 0,
    }
  }

  return <WorkspaceSettings usage={usage} />
}

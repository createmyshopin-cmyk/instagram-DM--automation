import Link from "next/link"

import { buttonVariants } from "@/components/ui/button-variants"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { requireOrgId } from "@/lib/org"
import { createServiceSupabaseClient } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"

function igBanner(ig?: string) {
  if (!ig) {
    return null
  }
  const map: Record<string, string> = {
    connected: "Instagram connected successfully.",
    connected_no_ig:
      "Facebook Page connected. No Instagram Business account was found on this Page — check Meta Business settings.",
    error: "Instagram connection was cancelled or failed.",
    invalid_state: "Invalid OAuth state. Try connecting again.",
    user_mismatch: "Signed-in user does not match the OAuth session.",
    token_error: "Could not exchange the authorization code for a token.",
    no_pages: "No Facebook Pages were found for this account. Connect a Page with Instagram.",
  }
  const text = map[ig] ?? `Connection status: ${ig}`
  return (
    <div
      className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground"
      data-testid="settings-ig-banner"
    >
      {text}
    </div>
  )
}

export default async function SettingsHubPage({
  searchParams,
}: {
  searchParams: Promise<{ ig?: string }>
}) {
  const orgId = await requireOrgId()
  const { ig } = await searchParams
  const sb = createServiceSupabaseClient()
  const { data: account } = await sb
    .from("instagram_accounts")
    .select("id,status,page_id,instagram_user_id,token_expiry")
    .eq("organization_id", orgId)
    .maybeSingle()

  return (
    <div className="mx-auto max-w-3xl space-y-6" data-testid="settings-page">
      <div>
        <h1 className="text-3xl font-bold [font-family:var(--font-manrope)]">Settings</h1>
        <p className="mt-2 text-muted-foreground">
          Manage workspace, members, and connections.
        </p>
      </div>

      {igBanner(ig)}

      <Card className="rounded-2xl shadow-sm">
        <CardHeader>
          <CardTitle>Instagram &amp; Meta</CardTitle>
          <CardDescription>
            Connect a Facebook Page with an Instagram Business account so webhooks and automations can run.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground">
            <p>
              Status:{" "}
              <span className="font-medium text-foreground">
                {account?.status ?? "not connected"}
              </span>
            </p>
            {account?.page_id ? (
              <p>
                Page ID: <span className="font-mono text-xs">{account.page_id}</span>
              </p>
            ) : null}
            {account?.instagram_user_id ? (
              <p>
                Instagram user ID:{" "}
                <span className="font-mono text-xs">{account.instagram_user_id}</span>
              </p>
            ) : null}
            {account?.token_expiry ? (
              <p>Token refresh by: {new Date(account.token_expiry).toLocaleString()}</p>
            ) : null}
          </div>
          <Link
            href="/api/instagram/connect"
            className={cn(
              buttonVariants(),
              "inline-flex bg-linear-to-r from-primary to-primary/85 text-primary-foreground"
            )}
            data-testid="settings-connect-instagram"
          >
            Connect Instagram
          </Link>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-dashed">
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
          <CardDescription>Members, invites, and plan limits.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/app/new-workspace" className={cn(buttonVariants({ variant: "outline" }))}>
            Open workspace settings
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}

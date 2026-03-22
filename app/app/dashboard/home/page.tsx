import { currentUser } from "@clerk/nextjs/server"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { requireOrgId } from "@/lib/org"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

export default async function DashboardHomePage() {
  const orgId = await requireOrgId()
  const user = await currentUser()
  const first =
    user?.firstName ||
    user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ||
    "there"

  const supabase = createServiceSupabaseClient()
  const [{ count: automationCount }, { count: contactCount }] = await Promise.all([
    supabase
      .from("automations")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", orgId),
    supabase
      .from("contacts")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", orgId),
  ])

  return (
    <div className="mx-auto max-w-6xl space-y-8" data-testid="dashboard-home">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-dark [font-family:var(--font-manrope)]">
          Welcome back, <span className="text-primary">{first}</span>.
        </h1>
        <p className="mt-2 text-muted-foreground">
          We&apos;ve captured {contactCount ?? 0} contacts and run{" "}
          {automationCount ?? 0} automations in your workspace.
        </p>
      </div>

      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-12 space-y-6 lg:col-span-7">
          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="[font-family:var(--font-manrope)]">Get Setup</CardTitle>
              <p className="text-sm text-muted-foreground">Profile strength · 20%</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                "Launch first automation",
                "Get a follow before DM",
                "FAQs",
                "Collect data with forms",
                "Refer & Earn",
              ].map((title, i) => (
                <div
                  key={title}
                  className="flex items-center justify-between rounded-xl border border-border/60 bg-white p-4"
                >
                  <div>
                    <p className="font-medium">{title}</p>
                    <p className="text-sm text-muted-foreground">Step {i + 1}</p>
                  </div>
                  <span className="text-xs font-medium text-primary">Set up</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
        <div className="col-span-12 space-y-6 lg:col-span-5">
          <Card className="overflow-hidden rounded-2xl border-0 bg-primary text-primary-foreground shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary-foreground [font-family:var(--font-manrope)]">
                <span className="material-symbols-outlined">filter_alt</span>
                Conversion Funnel
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { label: "Messages Sent", pct: 100 },
                { label: "Seen", pct: 72 },
                { label: "Pressed / CTA", pct: 34 },
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1 flex justify-between text-sm opacity-90">
                    <span>{row.label}</span>
                    <span>{row.pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-white"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="[font-family:var(--font-manrope)]">Audience growth</CardTitle>
              <p className="text-sm text-muted-foreground">Last 30 days</p>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary [font-family:var(--font-manrope)]">
                +128
              </p>
              <p className="text-sm text-muted-foreground">New followers</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

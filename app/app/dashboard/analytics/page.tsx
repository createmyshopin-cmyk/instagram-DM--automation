import { AnalyticsChart } from "@/components/dashboard/analytics-chart"
import { Card, CardContent } from "@/components/ui/card"
import { requireOrgId } from "@/lib/org"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

export default async function AnalyticsPage() {
  const orgId = await requireOrgId()
  const sb = createServiceSupabaseClient()
  const { data: series } = await sb
    .from("analytics")
    .select("metric_date,value,metric_type")
    .eq("organization_id", orgId)
    .eq("metric_type", "dm_sent")
    .order("metric_date", { ascending: true })
    .limit(14)

  const chartData =
    series?.map((s) => ({
      date: s.metric_date,
      dms: Number(s.value),
    })) ?? []

  if (chartData.length === 0) {
    const today = new Date()
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      chartData.push({
        date: d.toISOString().slice(0, 10),
        dms: 0,
      })
    }
  }

  const totalDms = chartData.reduce((acc, p) => acc + p.dms, 0)
  const lastPoint = chartData[chartData.length - 1]?.dms ?? 0

  return (
    <div className="mx-auto max-w-6xl space-y-8" data-testid="analytics-page">
      <div>
        <h1 className="text-3xl font-bold text-primary [font-family:var(--font-manrope)]">
          Analytics
        </h1>
        <p className="mt-2 text-muted-foreground">
          DM volume, engagement, and growth — wired to Supabase aggregates.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="rounded-2xl shadow-sm" data-testid="analytics-kpi-total">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground">DMs (14d window)</p>
            <p className="mt-2 text-3xl font-bold [font-family:var(--font-manrope)]">{totalDms}</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm" data-testid="analytics-kpi-latest">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground">Latest day</p>
            <p className="mt-2 text-3xl font-bold [font-family:var(--font-manrope)]">{lastPoint}</p>
          </CardContent>
        </Card>
      </div>

      <AnalyticsChart data={chartData} />
    </div>
  )
}

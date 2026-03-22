import Link from "next/link"

import { AutomationRowActions } from "@/components/dashboard/automation-row-actions"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button-variants"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { requireOrgId } from "@/lib/org"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

const PAGE_SIZE = 10

type AutomationsSearch = {
  tab?: "archived"
  q?: string
  channel: string
  trigger: string
  page: string
}

function serializeAutomationsSearch(s: AutomationsSearch): string {
  const p = new URLSearchParams()
  if (s.tab === "archived") {
    p.set("tab", "archived")
  }
  if (s.q?.trim()) {
    p.set("q", s.q.trim())
  }
  if (s.channel && s.channel !== "all") {
    p.set("channel", s.channel)
  }
  if (s.trigger && s.trigger !== "all") {
    p.set("trigger", s.trigger)
  }
  if (s.page && s.page !== "1") {
    p.set("page", s.page)
  }
  const str = p.toString()
  return str ? `/app/dashboard/automations?${str}` : "/app/dashboard/automations"
}

export default async function AutomationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string
    q?: string
    channel?: string
    trigger?: string
    page?: string
  }>
}) {
  const orgId = await requireOrgId()
  const { tab, q, channel, trigger, page: pageParam } = await searchParams
  const activeTab = tab === "archived" ? "archived" : "active"
  const pageNum = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1)
  const from = (pageNum - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  const search: AutomationsSearch = {
    tab: tab === "archived" ? "archived" : undefined,
    q,
    channel: channel ?? "all",
    trigger: trigger ?? "all",
    page: String(pageNum),
  }

  const href = (patch: Partial<AutomationsSearch>) =>
    serializeAutomationsSearch({ ...search, ...patch })

  const supabase = createServiceSupabaseClient()
  let query = supabase
    .from("automations")
    .select("*", { count: "exact" })
    .eq("organization_id", orgId)
    .order("updated_at", { ascending: false })

  if (activeTab === "archived") {
    query = query.eq("status", "archived")
  } else {
    query = query.neq("status", "archived")
  }

  if (q?.trim()) {
    query = query.ilike("name", `%${q.trim()}%`)
  }

  if (trigger && trigger !== "all") {
    query = query.eq("trigger_type", trigger)
  }

  const ch = channel ?? "all"
  if (ch === "dms") {
    query = query.or(
      "trigger_type.ilike.%dm%,trigger_type.eq.dm_received,trigger_type.ilike.%message%"
    )
  } else if (ch === "comments") {
    query = query.ilike("trigger_type", "%comment%")
  } else if (ch === "stories") {
    query = query.ilike("trigger_type", "%story%")
  }

  const { data: rows, count } = await query.range(from, to)

  const list = rows ?? []
  const total = count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const channelPill = (c: string, label: string) => {
    const active = (channel ?? "all") === c
    return (
      <Link
        href={href({ channel: c, page: "1" })}
        className={cn(
          "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
          active
            ? "border-primary bg-primary/10 text-primary"
            : "border-border bg-white text-muted-foreground hover:border-primary/40"
        )}
      >
        {label}
      </Link>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6" data-testid="automations-page">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary [font-family:var(--font-manrope)]">
            Automations
          </h1>
          <div className="mt-4 inline-flex rounded-xl bg-muted/80 p-1">
            <Link
              href={href({ tab: undefined, page: "1" })}
              className={cn(
                "rounded-lg px-4 py-2 text-sm font-medium",
                activeTab === "active"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Active
            </Link>
            <Link
              href={href({ tab: "archived", page: "1" })}
              className={cn(
                "rounded-lg px-4 py-2 text-sm font-medium",
                activeTab === "archived"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Archived
            </Link>
          </div>
        </div>
        <Link
          href="/app/dashboard/automations/new"
          className={cn(
            buttonVariants({ size: "lg" }),
            "rounded-xl bg-linear-to-r from-primary to-primary/85 text-primary-foreground"
          )}
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Create New
        </Link>
      </div>

      <Card className="rounded-2xl shadow-sm">
        <CardContent className="space-y-4 p-4">
          <form
            action="/app/dashboard/automations"
            method="get"
            className="flex flex-1 flex-col gap-3 md:flex-row md:items-end"
          >
            {search.tab === "archived" ? (
              <input type="hidden" name="tab" value="archived" />
            ) : null}
            {search.channel !== "all" ? (
              <input type="hidden" name="channel" value={search.channel} />
            ) : null}
            <div className="min-w-0 flex-1 space-y-2">
              <label className="text-sm font-medium text-muted-foreground" htmlFor="auto-search">
                Search automations
              </label>
              <Input
                id="auto-search"
                name="q"
                placeholder="Search automations…"
                defaultValue={q ?? ""}
                className="max-w-md"
              />
            </div>
            <div className="space-y-2">
              <span className="text-sm font-medium text-muted-foreground">Triggers</span>
              <select
                name="trigger"
                defaultValue={search.trigger}
                className="flex h-9 w-full min-w-[160px] rounded-lg border border-border bg-background px-3 text-sm md:w-auto"
              >
                <option value="all">All Triggers</option>
                <option value="comment">Comment</option>
                <option value="story">Story</option>
                <option value="dm">DM</option>
                <option value="manual">Manual</option>
              </select>
            </div>
            <input type="hidden" name="page" value="1" />
            <button type="submit" className={cn(buttonVariants({ variant: "secondary" }), "md:mb-0.5")}>
              Apply
            </button>
          </form>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">Filters:</span>
              {channelPill("all", "All channels")}
              {channelPill("dms", "DMs")}
              {channelPill("comments", "Comments")}
              {channelPill("stories", "Stories")}
            </div>
            <p className="text-sm text-muted-foreground">
              Showing {list.length} of {total} automations
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Automation</TableHead>
                <TableHead>Runs</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">
                    No automations yet. Create your first flow.
                  </TableCell>
                </TableRow>
              ) : (
                list.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                        </span>
                        <div>
                          <Link
                            href={`/app/dashboard/automations/${row.id}`}
                            className="font-semibold hover:underline"
                          >
                            {row.name}
                          </Link>
                          <p className="text-sm text-muted-foreground">
                            Trigger: {row.trigger_type}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-lg font-semibold [font-family:var(--font-manrope)]">
                        —
                      </span>
                      <p className="text-xs text-tertiary">Steady</p>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={
                          row.status === "active"
                            ? "bg-emerald-500/15 text-emerald-700"
                            : ""
                        }
                      >
                        {row.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.updated_at
                        ? new Date(row.updated_at).toLocaleDateString()
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <AutomationRowActions
                        automationId={row.id}
                        automationName={row.name}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {pageNum} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Link
              href={pageNum > 1 ? href({ page: String(pageNum - 1) }) : "#"}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                pageNum <= 1 && "pointer-events-none opacity-50"
              )}
              aria-disabled={pageNum <= 1}
            >
              Previous
            </Link>
            <Link
              href={pageNum < totalPages ? href({ page: String(pageNum + 1) }) : "#"}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                pageNum >= totalPages && "pointer-events-none opacity-50"
              )}
              aria-disabled={pageNum >= totalPages}
            >
              Next
            </Link>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="rounded-2xl border border-primary/10 bg-primary/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-primary">
              <span className="material-symbols-outlined">bolt</span>
              <span className="text-sm font-medium">Total Runs (30d)</span>
            </div>
            <p className="mt-3 text-3xl font-bold text-primary [font-family:var(--font-manrope)]">
              0
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="material-symbols-outlined">group</span>
              <span className="text-sm font-medium">New Leads</span>
            </div>
            <p className="mt-3 text-3xl font-bold [font-family:var(--font-manrope)]">0</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-tertiary">
              <span className="material-symbols-outlined">ads_click</span>
              <span className="text-sm font-medium">Avg. Conversion</span>
            </div>
            <p className="mt-3 text-3xl font-bold text-tertiary [font-family:var(--font-manrope)]">
              —
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

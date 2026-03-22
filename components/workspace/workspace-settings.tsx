"use client"

import { CreateOrganization, useOrganization } from "@clerk/nextjs"
import { useMemo } from "react"

import { inviteWorkspaceMember, removeWorkspaceMember } from "@/app/app/new-workspace/actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getPlanLimits } from "@/lib/plan-limits"
import { cn } from "@/lib/utils"

type Usage = {
  automationCount: number
  instagramAccountCount: number
}

function roleLabel(role: string) {
  if (role === "org:admin") {
    return "Admin"
  }
  if (role === "org:owner") {
    return "Owner"
  }
  return "Member"
}

function roleBadgeClass(role: string) {
  if (role === "org:owner") {
    return "bg-primary/15 text-primary"
  }
  if (role === "org:admin") {
    return "bg-secondary/20 text-secondary"
  }
  return "bg-muted text-muted-foreground"
}

export function WorkspaceSettings({ usage }: { usage: Usage }) {
  const limits = useMemo(() => getPlanLimits(), [])
  const { organization, memberships, isLoaded } = useOrganization({
    memberships: {
      pageSize: 50,
    },
  })

  const memberRows = memberships?.data ?? []
  const memberCount = memberships?.count ?? memberRows.length

  if (!isLoaded) {
    return (
      <div className="mx-auto max-w-3xl py-12 text-center text-muted-foreground">
        Loading workspace…
      </div>
    )
  }

  if (!organization) {
    return (
      <div className="mx-auto max-w-xl space-y-8 py-4" data-testid="workspace-create">
        <div>
          <h1 className="text-2xl font-bold [font-family:var(--font-manrope)]">
            Workspace Settings
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Create a workspace to use automations, contacts, and Instagram connections.
          </p>
        </div>
        <Card className="rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle>Section 1 — Create workspace</CardTitle>
            <CardDescription>Name your workspace to get started.</CardDescription>
          </CardHeader>
          <CardContent>
            <CreateOrganization
              appearance={{
                variables: { colorPrimary: "#7C5CFF" },
                elements: {
                  rootBox: "w-full",
                  card: "shadow-none border-0",
                },
              }}
              afterCreateOrganizationUrl="/app/dashboard/home"
            />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div
      className="mx-auto max-w-3xl space-y-8 py-4"
      data-testid="workspace-settings"
    >
      <div>
        <h1 className="text-2xl font-bold [font-family:var(--font-manrope)]">
          Workspace Settings
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage workspace members, set access levels, and invite new users within your plan
          limits.
        </p>
      </div>

      <Card className="rounded-2xl shadow-sm">
        <CardHeader>
          <CardTitle>Section 2 — Workspace members</CardTitle>
          <CardDescription>People with access to {organization.name}</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {memberRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-muted-foreground">
                    No members loaded.
                  </TableCell>
                </TableRow>
              ) : (
                memberRows.map((m) => {
                  const user = m.publicUserData
                  const label =
                    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
                    user?.identifier ||
                    "Member"
                  return (
                    <TableRow key={m.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{label}</span>
                          <span className="text-xs text-muted-foreground">
                            {user?.userId ?? m.publicUserData?.userId}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={cn("font-normal", roleBadgeClass(m.role))}>
                          {roleLabel(m.role)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {m.role !== "org:owner" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => {
                              if (
                                confirm(
                                  "Remove this member from the workspace?"
                                )
                              ) {
                                void removeWorkspaceMember(
                                  m.publicUserData?.userId ?? ""
                                )
                              }
                            }}
                          >
                            Remove
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm">
        <CardHeader>
          <CardTitle>Section 3 — Invite new members</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={inviteWorkspaceMember} className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                name="email"
                type="email"
                required
                placeholder="colleague@company.com"
                autoComplete="email"
              />
            </div>
            <div className="w-full space-y-2 sm:w-40">
              <Label htmlFor="invite-role">Role</Label>
              <select
                id="invite-role"
                name="role"
                defaultValue="org:member"
                className="flex h-9 w-full rounded-lg border border-border bg-background px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <option value="org:member">Member</option>
                <option value="org:admin">Admin</option>
              </select>
            </div>
            <Button type="submit" className="sm:mb-0.5">
              Send Invite
            </Button>
          </form>
          <p className="mt-3 text-xs text-muted-foreground">
            Invites are sent through Clerk. The recipient must accept to join.
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm">
        <CardHeader>
          <CardTitle>Section 4 — Plan limits</CardTitle>
          <CardDescription>Usage vs limits for this workspace</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Members</span>
              <span className="text-muted-foreground">
                {memberCount} / {limits.members}
              </span>
            </div>
            <Progress value={Math.min(100, (memberCount / limits.members) * 100)} />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Automations</span>
              <span className="text-muted-foreground">
                {usage.automationCount} / {limits.automations}
              </span>
            </div>
            <Progress
              value={Math.min(
                100,
                (usage.automationCount / limits.automations) * 100
              )}
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Instagram accounts</span>
              <span className="text-muted-foreground">
                {usage.instagramAccountCount} / {limits.instagramAccounts}
              </span>
            </div>
            <Progress
              value={Math.min(
                100,
                (usage.instagramAccountCount / limits.instagramAccounts) * 100
              )}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

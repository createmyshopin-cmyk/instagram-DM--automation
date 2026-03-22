import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent } from "@/components/ui/card"
import { requireOrgId } from "@/lib/org"
import { createServiceSupabaseClient } from "@/lib/supabase/server"

export default async function ContactsPage() {
  const orgId = await requireOrgId()
  const sb = createServiceSupabaseClient()
  const { data: rows } = await sb
    .from("contacts")
    .select("id,username,instagram_id,first_interaction_at,created_at")
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(100)

  const list = rows ?? []

  return (
    <div className="mx-auto max-w-6xl space-y-6" data-testid="contacts-page">
      <div>
        <h1 className="text-3xl font-bold text-primary [font-family:var(--font-manrope)]">
          Contacts
        </h1>
        <p className="mt-2 text-muted-foreground">
          Instagram CRM — usernames synced from automations and DMs.
        </p>
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-border bg-white shadow-sm md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Username</TableHead>
              <TableHead>Instagram ID</TableHead>
              <TableHead>First interaction</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="py-12 text-center text-muted-foreground">
                  No contacts yet — run an automation to capture leads.
                </TableCell>
              </TableRow>
            ) : (
              list.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.username ?? "—"}</TableCell>
                  <TableCell>{r.instagram_id ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {r.first_interaction_at
                      ? new Date(r.first_interaction_at).toLocaleString()
                      : "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-3 md:hidden">
        {list.length === 0 ? (
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              No contacts yet — run an automation to capture leads.
            </CardContent>
          </Card>
        ) : (
          list.map((r) => (
            <Card key={r.id} className="rounded-2xl shadow-sm" data-testid="contacts-card">
              <CardContent className="space-y-2 p-4">
                <p className="font-semibold">{r.username ?? "—"}</p>
                <p className="text-sm text-muted-foreground">
                  IG ID: {r.instagram_id ?? "—"}
                </p>
                <p className="text-xs text-muted-foreground">
                  First:{" "}
                  {r.first_interaction_at
                    ? new Date(r.first_interaction_at).toLocaleString()
                    : "—"}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

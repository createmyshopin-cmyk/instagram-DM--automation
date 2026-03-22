import { readFileSync } from "fs"
import { join } from "path"
import { describe, expect, it } from "vitest"

/**
 * Static checks on versioned SQL so RLS org isolation cannot drift without a failing test.
 * For live DB verification, run Supabase locally or use integration tests with service role.
 */
describe("RLS migration SQL", () => {
  const sql = readFileSync(
    join(process.cwd(), "supabase/migrations/20260101000000_init.sql"),
    "utf8"
  )

  it("enables RLS on tenant tables", () => {
    for (const table of [
      "organizations",
      "automations",
      "automation_nodes",
      "automation_edges",
      "contacts",
      "messages",
      "analytics",
      "instagram_accounts",
    ]) {
      expect(sql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`)
    }
  })

  it("policies use org_id JWT claim for automations family", () => {
    expect(sql).toContain("auth.jwt() ->> 'org_id'")
    expect(sql).toContain("automations_org_all")
    expect(sql).toContain("automation_nodes_org_all")
    expect(sql).toContain("automation_edges_org_all")
  })

  it("contacts and analytics are org-scoped", () => {
    expect(sql).toContain("contacts_org_all")
    expect(sql).toContain("analytics_org_all")
  })
})

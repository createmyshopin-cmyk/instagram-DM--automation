import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"

export async function requireOrg() {
  const { userId, orgId } = await auth()
  if (!userId) {
    redirect("/sign-in")
  }
  return { userId, orgId }
}

export async function requireOrgId() {
  const { orgId } = await requireOrg()
  if (!orgId) {
    redirect("/app/new-workspace")
  }
  return orgId
}

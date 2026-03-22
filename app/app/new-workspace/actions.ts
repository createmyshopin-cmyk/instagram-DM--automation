"use server"

import { auth, clerkClient } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"

type OrgRole = "org:admin" | "org:member"

export async function inviteWorkspaceMember(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim()
  const role = (String(formData.get("role") ?? "org:member") as OrgRole) || "org:member"
  const { orgId, userId } = await auth()
  if (!orgId || !userId) {
    throw new Error("Unauthorized")
  }
  if (!email) {
    throw new Error("Email required")
  }
  const client = await clerkClient()
  await client.organizations.createOrganizationInvitation({
    organizationId: orgId,
    emailAddress: email,
    role: role === "org:admin" ? "org:admin" : "org:member",
    inviterUserId: userId,
  })
  revalidatePath("/app/new-workspace")
}

export async function removeWorkspaceMember(userIdToRemove: string) {
  const { orgId } = await auth()
  if (!orgId) {
    throw new Error("Unauthorized")
  }
  const client = await clerkClient()
  await client.organizations.deleteOrganizationMembership({
    organizationId: orgId,
    userId: userIdToRemove,
  })
  revalidatePath("/app/new-workspace")
}

export async function updateMemberRole(userIdToUpdate: string, role: OrgRole) {
  const { orgId } = await auth()
  if (!orgId) {
    throw new Error("Unauthorized")
  }
  const client = await clerkClient()
  await client.organizations.updateOrganizationMembership({
    organizationId: orgId,
    userId: userIdToUpdate,
    role,
  })
  revalidatePath("/app/new-workspace")
}

/** Plan caps — override via env for Phase 2 workspace UI (billing integration later). */
export function getPlanLimits() {
  return {
    members: Number(process.env.NEXT_PUBLIC_PLAN_MAX_MEMBERS ?? 10),
    automations: Number(process.env.NEXT_PUBLIC_PLAN_MAX_AUTOMATIONS ?? 20),
    instagramAccounts: Number(process.env.NEXT_PUBLIC_PLAN_MAX_INSTAGRAM ?? 5),
  }
}

"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

import {
  archiveAutomation,
  duplicateAutomation,
} from "@/app/app/dashboard/automations/actions"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function AutomationRowActions({
  automationId,
  automationName,
}: {
  automationId: string
  automationName: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "text-muted-foreground",
          pending && "pointer-events-none opacity-50"
        )}
        disabled={pending}
        aria-label={`Actions for ${automationName}`}
      >
        <span className="material-symbols-outlined text-[20px]">more_horiz</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => router.push(`/app/dashboard/automations/${automationId}`)}
        >
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            startTransition(async () => {
              const newId = await duplicateAutomation(automationId)
              router.push(`/app/dashboard/automations/${newId}`)
            })
          }
        >
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive"
          onClick={() =>
            startTransition(async () => {
              if (confirm("Archive this automation?")) {
                await archiveAutomation(automationId)
                router.refresh()
              }
            })
          }
        >
          Archive
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

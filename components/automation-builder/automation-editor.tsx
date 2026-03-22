"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState, useTransition } from "react"

import { publishAutomation, saveAutomationDraft } from "@/app/app/dashboard/automations/actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { FlowBuilder } from "./flow-builder"

type AutomationRow = {
  id: string
  name: string
  status: string
}

function storageKey(id: string) {
  return `automation-editor-note-${id}`
}

export function AutomationEditor({ automation }: { automation: AutomationRow }) {
  const router = useRouter()
  const [tab, setTab] = useState("editor")
  const [status, setStatus] = useState(automation.status)
  const [pending, startTransition] = useTransition()
  const saveFlowRef = useRef<(() => Promise<void>) | null>(null)
  const [previewNote, setPreviewNote] = useState("")

  useEffect(() => {
    queueMicrotask(() => {
      try {
        setPreviewNote(localStorage.getItem(storageKey(automation.id)) ?? "")
      } catch {
        setPreviewNote("")
      }
    })
  }, [automation.id])

  const persistNote = useCallback(
    (value: string) => {
      setPreviewNote(value)
      try {
        localStorage.setItem(storageKey(automation.id), value)
      } catch {
        /* ignore */
      }
    },
    [automation.id]
  )

  const handleSave = () => {
    if (tab === "flow") {
      void saveFlowRef.current?.()
    } else {
      startTransition(async () => {
        await saveAutomationDraft(automation.id)
        router.refresh()
      })
    }
  }

  const handlePublish = () => {
    startTransition(async () => {
      if (tab === "flow" && saveFlowRef.current) {
        await saveFlowRef.current()
      }
      await publishAutomation(automation.id)
      setStatus("active")
      router.refresh()
    })
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col gap-4" data-testid="automation-editor">
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b border-border bg-neutral/95 pb-4 backdrop-blur">
        <Link
          href="/app/dashboard/automations"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "gap-1")}
          data-testid="automation-back"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold [font-family:var(--font-manrope)]">
          {automation.name}
        </h1>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setStatus((s) => (s === "active" ? "paused" : "active"))}
        >
          Status: {status}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleSave}
          disabled={pending}
          data-testid="automation-save"
        >
          Save
        </Button>
        <Button
          type="button"
          size="sm"
          className="bg-emerald-600 text-white hover:bg-emerald-700"
          onClick={handlePublish}
          disabled={pending}
          data-testid="automation-publish"
        >
          Publish
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex flex-1 flex-col gap-4">
        <TabsList variant="line" className="w-fit">
          <TabsTrigger value="editor" data-testid="automation-tab-editor">
            Editor
          </TabsTrigger>
          <TabsTrigger value="flow" data-testid="automation-tab-flow">
            Flow
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="editor"
          className="rounded-2xl border border-dashed border-border bg-white p-8"
          data-testid="automation-editor-panel"
        >
          <div className="dotted-grid mx-auto max-w-lg rounded-2xl border border-border/60 p-8 text-center">
            <p className="text-sm font-medium text-muted-foreground">Preview Automation</p>
            <div className="mx-auto mt-6 aspect-[9/19] max-w-[220px] rounded-[2rem] border-8 border-dark bg-white shadow-xl">
              <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-xs text-muted-foreground">
                Instagram preview mock
              </div>
            </div>
            <div className="mt-6 text-left">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="editor-note">
                Draft notes (saved in this browser)
              </label>
              <Textarea
                id="editor-note"
                value={previewNote}
                onChange={(e) => persistNote(e.target.value)}
                placeholder="Keywords, DM copy ideas…"
                className="mt-2 min-h-[100px]"
                data-testid="automation-editor-notes"
              />
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              Configure keywords and DM copy in the full build — this tab mirrors the reference layout.
            </p>
          </div>
        </TabsContent>
        <TabsContent value="flow" className="min-h-0 flex-1" data-testid="automation-flow-panel">
          <FlowBuilder
            automationId={automation.id}
            onRegisterSave={(fn) => {
              saveFlowRef.current = fn
            }}
            onSaved={() => router.refresh()}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

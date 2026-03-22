"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  addEdge,
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  MiniMap,
  Node,
  NodeTypes,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

import { FlowCanvasNode } from "./flow-canvas-node"

const defaultTypes: NodeTypes = {
  trigger: FlowCanvasNode,
  action: FlowCanvasNode,
  logic: FlowCanvasNode,
  utility: FlowCanvasNode,
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)")
    const apply = () => setIsMobile(mq.matches)
    apply()
    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [])
  return isMobile
}

function cloneGraph(nodes: Node[], edges: Edge[]) {
  return {
    nodes: structuredClone(nodes),
    edges: structuredClone(edges),
  }
}

function InnerFlow({
  automationId,
  onSaved,
  onRegisterSave,
}: {
  automationId: string
  onSaved?: () => void
  onRegisterSave?: (save: () => Promise<void>) => void
}) {
  const { fitView } = useReactFlow()
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const isMobile = useIsMobile()

  useEffect(() => {
    if (!isMobile) {
      setSettingsOpen(false)
    }
  }, [isMobile])

  const past = useRef<{ nodes: Node[]; edges: Edge[] }[]>([])
  const future = useRef<{ nodes: Node[]; edges: Edge[] }[]>([])
  const isMobileRef = useRef(false)
  useEffect(() => {
    isMobileRef.current = isMobile
  }, [isMobile])

  const pushHistory = useCallback(() => {
    past.current.push(cloneGraph(nodes, edges))
    if (past.current.length > 40) {
      past.current.shift()
    }
    future.current = []
  }, [nodes, edges])

  const undo = useCallback(() => {
    const snap = past.current.pop()
    if (!snap) {
      return
    }
    future.current.push(cloneGraph(nodes, edges))
    setNodes(snap.nodes)
    setEdges(snap.edges)
  }, [nodes, edges, setEdges, setNodes])

  const redo = useCallback(() => {
    const snap = future.current.pop()
    if (!snap) {
      return
    }
    past.current.push(cloneGraph(nodes, edges))
    setNodes(snap.nodes)
    setEdges(snap.edges)
  }, [nodes, edges, setEdges, setNodes])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const res = await fetch(`/api/automations/${automationId}/flow`)
      if (!res.ok) {
        return
      }
      const data = (await res.json()) as {
        nodes: Node[]
        edges: Edge[]
      }
      if (cancelled) {
        return
      }
      if (data.nodes?.length) {
        setNodes(data.nodes)
        setEdges(data.edges ?? [])
      } else {
        setNodes([
          {
            id: crypto.randomUUID(),
            type: "trigger",
            position: { x: 120, y: 80 },
            data: {
              label: "Post Comment Trigger",
              description: "Starts when a keyword matches",
            },
          },
        ])
        setEdges([])
      }
      setLoaded(true)
      requestAnimationFrame(() => fitView({ padding: 0.2 }))
    })()
    return () => {
      cancelled = true
    }
  }, [automationId, fitView, setEdges, setNodes])

  const save = useCallback(async () => {
    setSaving(true)
    try {
      const body = {
        nodes: nodes.map((n) => ({
          id: n.id,
          type: n.type ?? "action",
          position: n.position,
          data: { ...(n.data as object) },
        })),
        edges: edges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle ?? null,
          targetHandle: e.targetHandle ?? null,
        })),
      }
      const res = await fetch(`/api/automations/${automationId}/flow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        throw new Error(await res.text())
      }
      onSaved?.()
    } finally {
      setSaving(false)
    }
  }, [automationId, edges, nodes, onSaved])

  useEffect(() => {
    onRegisterSave?.(save)
  }, [onRegisterSave, save])

  const onConnect = useCallback(
    (c: Connection) => {
      pushHistory()
      setEdges((eds) =>
        addEdge(
          {
            ...c,
            id: crypto.randomUUID(),
            type: "smoothstep",
          },
          eds
        )
      )
    },
    [pushHistory, setEdges]
  )

  const addNode = useCallback(
    (type: "action" | "utility") => {
      pushHistory()
      setNodes((nds) => [
        ...nds,
        {
          id: crypto.randomUUID(),
          type,
          position: { x: 200 + nds.length * 24, y: 220 + nds.length * 12 },
          data: {
            label: type === "action" ? "Send DM" : "Delay",
            description:
              type === "action" ? "Message the user" : "Wait before next step",
          },
        },
      ])
    },
    [pushHistory, setNodes]
  )

  const nodeTypes = useMemo(() => defaultTypes, [])

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) ?? null,
    [nodes, selectedId]
  )

  const updateSelectedData = useCallback(
    (patch: Record<string, unknown>) => {
      if (!selectedId) {
        return
      }
      pushHistory()
      setNodes((nds) =>
        nds.map((n) =>
          n.id === selectedId
            ? {
                ...n,
                data: { ...(n.data as object), ...patch },
              }
            : n
        )
      )
    },
    [pushHistory, selectedId, setNodes]
  )

  if (!loaded) {
    return (
      <div className="flex h-[560px] items-center justify-center text-muted-foreground">
        Loading canvas…
      </div>
    )
  }

  return (
    <>
      <div
        data-testid="flow-canvas"
        className="relative max-h-[min(70vh,720px)] min-h-[320px] w-full overflow-auto rounded-2xl border border-border bg-[#F6F7FB]"
      >
        <div className="h-[min(70vh,720px)] min-h-[480px] w-full min-w-[600px]" data-testid="react-flow">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onSelectionChange={({ nodes: sel }) => {
              const id = sel[0]?.id ?? null
              setSelectedId(id)
              if (isMobileRef.current && id) {
                setSettingsOpen(true)
              }
            }}
            nodeTypes={nodeTypes}
            fitView
            proOptions={{ hideAttribution: true }}
            className="rounded-2xl"
          >
            <Background gap={24} variant={BackgroundVariant.Dots} color="#c9c4d8" />
            <MiniMap
              className="!bg-white/90"
              maskColor="rgba(124, 92, 255, 0.12)"
            />
            <Controls className="!bg-white/95 !shadow-lg" />
            <Panel position="bottom-center" className="m-4 max-w-[calc(100%-2rem)]">
              <div
                data-testid="flow-toolbar"
                className="flex flex-wrap justify-center gap-2 rounded-2xl border border-border bg-white/95 px-3 py-2 shadow-2xl backdrop-blur"
              >
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="flow-undo"
                onClick={() => undo()}
                disabled={past.current.length === 0}
              >
                Undo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="flow-redo"
                onClick={() => redo()}
                disabled={future.current.length === 0}
              >
                Redo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="flow-add-action"
                onClick={() => addNode("action")}
              >
                + Action
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="flow-add-utility"
                onClick={() => addNode("utility")}
              >
                + Utility
              </Button>
              <Button
                type="button"
                size="sm"
                data-testid="flow-save"
                onClick={() => void save()}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save graph"}
              </Button>
              </div>
            </Panel>
          </ReactFlow>
        </div>
      </div>

      {!isMobile && selectedNode ? (
        <div className="mt-4 rounded-2xl border border-border bg-white p-4 shadow-sm md:max-w-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Node settings
          </p>
          <div className="mt-3 space-y-3">
            <div className="space-y-1">
              <Label htmlFor="node-label">Title</Label>
              <Input
                id="node-label"
                value={(selectedNode.data?.label as string) ?? ""}
                onChange={(e) => updateSelectedData({ label: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="node-desc">Description</Label>
              <Input
                id="node-desc"
                value={(selectedNode.data?.description as string) ?? ""}
                onChange={(e) => updateSelectedData({ description: e.target.value })}
              />
            </div>
          </div>
        </div>
      ) : null}

      <Sheet
        open={isMobile && settingsOpen && !!selectedNode}
        onOpenChange={(open) => {
          setSettingsOpen(open)
          if (!open) {
            setSelectedId(null)
          }
        }}
      >
        <SheetContent side="bottom" className="rounded-t-2xl" data-testid="flow-node-settings-sheet">
          <SheetHeader>
            <SheetTitle>Node settings</SheetTitle>
          </SheetHeader>
          {selectedNode ? (
            <div className="space-y-3 px-1 pb-4">
              <div className="space-y-1">
                <Label htmlFor="m-node-label">Title</Label>
                <Input
                  id="m-node-label"
                  value={(selectedNode.data?.label as string) ?? ""}
                  onChange={(e) => updateSelectedData({ label: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-node-desc">Description</Label>
                <Input
                  id="m-node-desc"
                  value={(selectedNode.data?.description as string) ?? ""}
                  onChange={(e) => updateSelectedData({ description: e.target.value })}
                />
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  )
}

export function FlowBuilder({
  automationId,
  onSaved,
  onRegisterSave,
}: {
  automationId: string
  onSaved?: () => void
  onRegisterSave?: (save: () => Promise<void>) => void
}) {
  return (
    <ReactFlowProvider>
      <InnerFlow
        automationId={automationId}
        onSaved={onSaved}
        onRegisterSave={onRegisterSave}
      />
    </ReactFlowProvider>
  )
}

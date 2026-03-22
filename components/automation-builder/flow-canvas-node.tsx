"use client"

import { Handle, NodeProps, Position } from "@xyflow/react"

import { cn } from "@/lib/utils"

const headerClass: Record<string, string> = {
  trigger: "bg-primary text-primary-foreground",
  action: "bg-white text-foreground border-b border-border",
  logic: "bg-tertiary/90 text-white",
  utility: "bg-secondary/90 text-secondary-foreground",
}

export function FlowCanvasNode({ id, data, selected, type }: NodeProps) {
  const t = type ?? "action"
  const label = (data?.label as string) ?? t
  const description = (data?.description as string) ?? ""

  return (
    <div
      data-testid="flow-node"
      data-node-id={id}
      className={cn(
        "w-72 overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-black/5",
        selected && "outline-2 outline-offset-2 outline-primary"
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2 px-3 py-2 text-xs font-semibold uppercase tracking-wide [font-family:var(--font-manrope)]",
          headerClass[t] ?? headerClass.action
        )}
      >
        <span className="material-symbols-outlined text-[16px]">account_tree</span>
        {t}
      </div>
      <div className="space-y-1 px-3 py-3">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-primary !border-white"
        data-testid="flow-handle-target"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-primary !border-white"
        data-testid="flow-handle-source"
      />
    </div>
  )
}

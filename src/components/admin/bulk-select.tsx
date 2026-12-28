"use client";

import { useState, useTransition, type ReactNode } from "react";

import { useConfirm } from "@/components/ui/confirm";
import { cn } from "@/lib/utils";

/** `danger`: asks in a popup first. */
export type BulkAction = { label: string; run: (ids: string[]) => Promise<unknown>; danger?: boolean; /** What will happen, for the popup. */ warning?: string };

/**
 * Checkbox list with a bar that follows the page: tick rows and the actions appear in it. Rows render as children of <BulkRow>;
 * the container tracks which ids are selected.
 */
export function BulkList({ ids, actions, children, selectAllLabel = "Select all", extra }: { ids: string[]; actions: BulkAction[]; children: (api: { selected: Set<string>; toggle: (id: string) => void }) => ReactNode; selectAllLabel?: string; /** One more control in the bar for what is ticked. */ extra?: (ids: string[], done: () => void) => ReactNode }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const [confirm, dialog] = useConfirm("en");
  const act = async (a: BulkAction) => {
    const chosen = ids.filter((i) => selected.has(i));
    if (a.danger && !(await confirm({ title: `${a.label} ${chosen.length} ${chosen.length === 1 ? "item" : "items"}?`, text: a.warning ?? "", confirmLabel: a.label, cancelLabel: "Cancel", mode: "forever" }))) return;
    start(async () => {
      await a.run(chosen);
      setSelected(new Set());
    });
  };
  const all = ids.length > 0 && ids.every((i) => selected.has(i));

  return (
    <div>
      <div className={cn("sticky top-[calc(var(--header-h)+0.5rem)] z-20 mb-2 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-3 py-1.5 transition-colors", selected.size ? "bg-foreground text-background shadow-float" : "")}>
        <label className="inline-flex min-h-9 cursor-pointer items-center gap-2.5 text-sm font-semibold">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={all} onChange={() => setSelected(all ? new Set() : new Set(ids))} />
          {selected.size ? `${selected.size} selected` : selectAllLabel}
        </label>
        {selected.size > 0 && (
          <span className="ml-auto flex flex-wrap items-center gap-1.5">
            {extra?.(ids.filter((i) => selected.has(i)), () => setSelected(new Set()))}
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                disabled={pending}
                className={cn("inline-flex h-9 items-center rounded-full bg-background px-3.5 text-sm font-semibold transition hover:opacity-85 disabled:opacity-50", a.danger ? "text-danger" : "text-foreground")}
                onClick={() => act(a)}
              >
                {a.label}
              </button>
            ))}
            <button type="button" onClick={() => setSelected(new Set())} className="inline-flex h-9 items-center rounded-full px-3 text-sm font-medium opacity-80 hover:opacity-100">
              Cancel
            </button>
          </span>
        )}
      </div>
      {dialog}
      {children({ selected, toggle })}
    </div>
  );
}

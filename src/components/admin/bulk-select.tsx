"use client";

import { useState, useTransition, type ReactNode } from "react";

import { btnGhost } from "./ui";

type Action = { label: string; run: (ids: string[]) => Promise<unknown>; danger?: boolean };

/**
 * Checkbox list with a sticky bulk-action bar. Rows render as children of <BulkRow>;
 * the container tracks which ids are selected.
 */
export function BulkList({ ids, actions, children, selectAllLabel = "Select all" }: { ids: string[]; actions: Action[]; children: (api: { selected: Set<string>; toggle: (id: string) => void }) => ReactNode; selectAllLabel?: string }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const all = ids.length > 0 && ids.every((i) => selected.has(i));

  return (
    <div>
      <div className="sticky top-16 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/95 px-3 py-2 shadow-soft backdrop-blur">
        <label className="inline-flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={all} onChange={() => setSelected(all ? new Set() : new Set(ids))} />
          {selectAllLabel}
        </label>
        <span className="text-sm text-muted-foreground">{selected.size} selected</span>
        <span className="ml-auto flex flex-wrap gap-2">
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              disabled={pending || selected.size === 0}
              className={a.danger ? `${btnGhost} text-danger` : btnGhost}
              onClick={() =>
                start(async () => {
                  await a.run([...selected]);
                  setSelected(new Set());
                })
              }
            >
              {pending ? "…" : a.label}
            </button>
          ))}
        </span>
      </div>
      {children({ selected, toggle })}
    </div>
  );
}

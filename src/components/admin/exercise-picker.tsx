"use client";

import { Puzzle, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { KIND_INFO } from "@/lib/exercises/syntax";
import type { Kind } from "@/lib/exercises/model";

type Item = { slug: string; title: string; kind: Kind; status: string };

/** Toolbar popover: search exercises and insert `::exercise[slug]` at the cursor. */
export function ExercisePicker({ onPick, disabled }: { onPick: (slug: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // Fixed, so a scrolling toolbar can't clip it.
  const [at, setAt] = useState({ top: 0, left: 0 });
  const toggle = () => {
    const r = box.current?.getBoundingClientRect();
    if (r) setAt({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left, window.innerWidth - 328)) });
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      const res = await fetch(`/api/admin/exercises?q=${encodeURIComponent(q)}`).catch(() => null);
      setItems(res?.ok ? ((await res.json()) as { items: Item[] }).items : []);
    }, 200);
    return () => clearTimeout(t);
  }, [open, q]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button type="button" title="Exercise" aria-label="Insert exercise" disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={toggle} className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-card disabled:opacity-40">
        <Puzzle className="size-4" />
      </button>
      {open && (
        <div style={at} className="fixed z-[70] w-80 max-w-[85vw] overflow-hidden rounded-2xl border border-border bg-card shadow-float">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="size-4 text-muted-foreground" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exercises" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            <button type="button" aria-label="Close" onClick={() => setOpen(false)}>
              <X className="size-4" />
            </button>
          </div>
          <ul className="max-h-72 overflow-y-auto py-1">
            {items === null ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">Loading…</li>
            ) : items.length === 0 ? (
              <li className="px-3 py-2 text-sm text-muted-foreground">Nothing found. Create one under Admin → Exercises.</li>
            ) : (
              items.map((it) => (
                <li key={it.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(it.slug);
                      setOpen(false);
                    }}
                    className="flex w-full flex-col px-3 py-2 text-left hover:bg-muted"
                  >
                    <span className="truncate text-sm font-medium">{it.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {KIND_INFO[it.kind]?.en} · {it.slug}
                      {it.status !== "published" ? ` · ${it.status}` : ""}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

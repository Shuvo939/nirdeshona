"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type Segment = { id: string; label: string; panel: ReactNode; /** Built only when first opened (heavy, and repeated elsewhere). */ lazy?: boolean };

/**
 * A page's parts as an app's segmented control that stays under the header while reading. Every
 * panel is in the HTML (search engines read them all); the address keeps the open one (`#test`), so a link can
 * point at it and "back" returns to it.
 */
export function Segments({ items, label }: { items: Segment[]; label: string }) {
  const uid = useId();
  const [on, setOn] = useState(items[0].id);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const top = useRef<HTMLDivElement>(null);
  const ids = items.map((i) => i.id).join(" ");

  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1);
      if (!id || !ids.split(" ").includes(id)) return;
      setOn(id);
      setSeen((s) => new Set(s).add(id));
      requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
    };
    queueMicrotask(read);
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [ids]);

  const open = (id: string) => {
    setOn(id);
    setSeen((s) => new Set(s).add(id));
    window.history.replaceState(window.history.state, "", `#${id}`);
    // Deep in a long panel: start the new one from its top.
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  };
  const keys = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = items[(items.findIndex((i) => i.id === on) + step + items.length) % items.length];
    open(next.id);
    document.getElementById(`${uid}-t-${next.id}`)?.focus();
  };

  return (
    <div ref={top} className="scroll-mt-16">
      <div className="sticky top-16 z-20 -mx-4 mb-4 border-b border-border bg-background/95 px-4 py-2 backdrop-blur-md sm:mx-0 sm:rounded-b-2xl sm:border-x sm:px-2">
        <div role="tablist" aria-label={label} onKeyDown={keys} className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-muted p-1">
          {items.map((i) => (
            <button
              key={i.id}
              id={`${uid}-t-${i.id}`}
              type="button"
              role="tab"
              aria-selected={on === i.id}
              aria-controls={`${uid}-p-${i.id}`}
              tabIndex={on === i.id ? 0 : -1}
              onClick={() => open(i.id)}
              className={cn("h-10 min-w-0 truncate rounded-xl px-1 text-sm font-semibold transition", on === i.id ? "bg-background text-foreground shadow-sm dark:bg-white/15" : "text-muted-foreground active:bg-background/60")}
            >
              {i.label}
            </button>
          ))}
        </div>
      </div>
      {items.map((i) => (
        <div key={i.id} id={`${uid}-p-${i.id}`} role="tabpanel" aria-labelledby={`${uid}-t-${i.id}`} hidden={on !== i.id}>
          {i.lazy && !seen.has(i.id) ? null : i.panel}
        </div>
      ))}
    </div>
  );
}

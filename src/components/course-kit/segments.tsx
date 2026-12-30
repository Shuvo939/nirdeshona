"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type Segment = { id: string; label: string; /** A small mark on the tab, e.g. an unread dot. */ badge?: ReactNode; panel: ReactNode; /** Built only when first opened (heavy, and repeated elsewhere). */ lazy?: boolean };

/**
 * A page's parts as an app's segmented control that stays under the header while reading. Every
 * panel is in the HTML (search engines read them all); the address keeps the open one (`#test`), so a link can
 * point at it and "back" returns to it.
 */
export function Segments({ items, label, scroll, barClass }: { items: Segment[]; label: string; /** Many tabs: each as wide as its name, sliding sideways on a phone. */ scroll?: boolean; barClass?: string }) {
  const uid = useId();
  const [on, setOn] = useState(items[0].id);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const top = useRef<HTMLDivElement>(null);
  const ids = items.map((i) => i.id).join(" ");

  // A tab at the edge of a sliding row comes fully into view (only the row moves).
  const reveal = useCallback(
    (id: string) => {
      const tab = document.getElementById(`${uid}-t-${id}`);
      const row = tab?.parentElement;
      if (tab && row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
    },
    [uid],
  );

  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1);
      if (!id || !ids.split(" ").includes(id)) return;
      setOn(id);
      setSeen((s) => new Set(s).add(id));
      requestAnimationFrame(() => {
        top.current?.scrollIntoView({ block: "start" });
        reveal(id);
      });
    };
    queueMicrotask(read);
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [ids, reveal]);

  const open = (id: string) => {
    setOn(id);
    setSeen((s) => new Set(s).add(id));
    window.history.replaceState(window.history.state, "", `#${id}`);
    reveal(id);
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
      <div className={cn("sticky top-(--header-h) z-20 -mx-4 mb-4 border-b border-border bg-background/95 px-4 py-2 backdrop-blur-md sm:mx-0 sm:rounded-b-2xl sm:border-x sm:px-2 lg:rounded-none lg:border-0 lg:bg-(--page) lg:px-0 lg:backdrop-blur-none", barClass)}>
        <div role="tablist" aria-label={label} onKeyDown={keys} className={cn("gap-1 rounded-2xl bg-muted p-1 lg:bg-card lg:shadow-soft", scroll ? "no-scrollbar relative flex overflow-x-auto" : "grid auto-cols-fr grid-flow-col")}>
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
              className={cn("relative h-10 rounded-xl text-sm font-semibold transition", scroll ? "flex-1 whitespace-nowrap px-3.5" : "min-w-0 truncate px-1", on === i.id ? "bg-background text-foreground shadow-sm lg:bg-muted lg:shadow-none dark:bg-white/15" : "text-muted-foreground active:bg-background/60")}
            >
              {i.label}
              {i.badge}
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

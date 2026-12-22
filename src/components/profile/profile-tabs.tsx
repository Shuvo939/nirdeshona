"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The profile's activity: posts / writing / comments as pill tabs (LinkedIn's "Activity"). Empty tabs are left out. */
export function ProfileTabs({ tabs }: { tabs: { key: string; label: string; count: number; body: ReactNode }[] }) {
  const shown = tabs.filter((t) => t.count > 0);
  const list = shown.length ? shown : tabs.slice(0, 1);
  const [on, setOn] = useState(list[0]?.key);
  const cur = list.find((t) => t.key === on) ?? list[0];
  return (
    <div>
      {list.length > 1 && (
        <div role="tablist" className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1">
          {list.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.key === cur?.key}
              onClick={() => setOn(t.key)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition",
                t.key === cur?.key ? "border-transparent bg-foreground text-background" : "border-border text-foreground/80 hover:bg-muted",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      <div role="tabpanel">{cur?.body}</div>
    </div>
  );
}

/** First `n` children, then "Show all" (a list that can grow long: posts, certificates, comments). */
export function ShowMore({ items, n = 3, more, less }: { items: ReactNode[]; n?: number; more: string; less: string }) {
  const [all, setAll] = useState(false);
  const list = all ? items : items.slice(0, n);
  return (
    <>
      {list}
      {items.length > n && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-1 flex h-11 w-full items-center justify-center gap-1.5 border-t border-border text-[15px] font-semibold text-foreground/80 hover:bg-muted/60">
          {all ? less : `${more} →`}
        </button>
      )}
    </>
  );
}

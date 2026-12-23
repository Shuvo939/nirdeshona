"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The tabs of "My writing" (All / Drafts / In review / Published): switching filters the list in
 * place, like the feed's tabs — no new page; the address keeps ?tab= so Back and sharing still work.
 */
export function WritingTabs({ tabs, items, initial, label, none }: { tabs: { key: string; label: string; count: string }[]; items: { status: string; node: ReactNode }[]; initial: string; label: string; none: string }) {
  const [tab, setTab] = useState(initial);
  const shown = items.filter((i) => tab === "all" || i.status === tab);
  const pick = (k: string) => {
    setTab(k);
    const url = new URL(window.location.href);
    if (k === "all") url.searchParams.delete("tab");
    else url.searchParams.set("tab", k);
    window.history.replaceState(window.history.state, "", url);
  };
  return (
    <>
      <div role="tablist" aria-label={label} className="no-scrollbar flex gap-5 overflow-x-auto border-b border-border px-4">
        {tabs.map((x) => (
          <button
            key={x.key}
            type="button"
            role="tab"
            aria-selected={tab === x.key}
            onClick={() => pick(x.key)}
            className={cn("-mb-px inline-flex h-12 shrink-0 items-center gap-1.5 border-b-2 text-[15px] font-semibold transition", tab === x.key ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {x.label}
            <span className="rounded-full bg-muted px-1.5 text-xs font-medium tabular-nums">{x.count}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? <p className="px-4 py-10 text-center text-sm text-muted-foreground">{none}</p> : <ul className="flex flex-col divide-y divide-border">{shown.map((i) => i.node)}</ul>}
    </>
  );
}

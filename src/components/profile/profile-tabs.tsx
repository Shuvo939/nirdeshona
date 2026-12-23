"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The profile's activity: posts / writing / comments as pill tabs (LinkedIn's "Activity"). Empty tabs are left out. */
export function ProfileTabs({
  tabs,
  feed = false,
  initial,
  param,
  sticky = false,
}: {
  /** The tab to open first (e.g. from ?tab= in the address). */
  initial?: string;
  /** Keep the chosen tab in the address under this name, so "back" to this page reopens it. */
  param?: string;
  /** Feed look: the tab row stays under the phone top bar while scrolling. */
  sticky?: boolean;
  /** `always`: shown even when empty (e.g. About). */
  tabs: { key: string; label: string; count: number; body: ReactNode; always?: boolean }[];
  /** Facebook profile look: the tabs as an underlined row in their own white card, the panel on the page canvas (post cards like the feed). */
  feed?: boolean;
}) {
  const shown = tabs.filter((t) => t.count > 0 || t.always);
  const list = shown.length ? shown : tabs.slice(0, 1);
  const [on, setOn] = useState(list.some((t) => t.key === initial) ? initial : list[0]?.key);
  const cur = list.find((t) => t.key === on) ?? list[0];
  const pick = (key: string) => {
    setOn(key);
    if (!param) return;
    const u = new URL(window.location.href);
    if (key === list[0]?.key) u.searchParams.delete(param);
    else u.searchParams.set(param, key);
    window.history.replaceState(window.history.state, "", u);
  };
  if (feed)
    return (
      <div className="flex flex-col gap-2 sm:gap-3">
        <div role="tablist" className={cn("no-scrollbar flex overflow-x-auto bg-card px-2 shadow-soft sm:rounded-2xl", sticky && "max-sm:sticky max-sm:top-14 max-sm:z-30 max-sm:border-b max-sm:border-border max-sm:shadow-none")}>
          {list.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.key === cur?.key}
              onClick={() => pick(t.key)}
              className={cn("relative shrink-0 px-4 py-3.5 text-[15px] font-semibold transition", t.key === cur?.key ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              {t.label}
              {t.key === cur?.key && <span aria-hidden className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-foreground" />}
            </button>
          ))}
        </div>
        {list.map((t) => (
          <div key={t.key} role="tabpanel" hidden={t.key !== cur?.key}>
            {t.body}
          </div>
        ))}
      </div>
    );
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
              onClick={() => pick(t.key)}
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

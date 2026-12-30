"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * A studio on computers: its own panels at both sides, from the header to the bottom of the screen, and the work
 * between them. While they are there the menu of the tools steps aside (globals.css, "Studios").
 */
const WIDE = "(min-width: 1024px)";
const watch = (tell: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", tell);
  return () => m.removeEventListener("change", tell);
};
/** Is there room for both panels? On the server and at first: no. */
export const useDesk = () => useSyncExternalStore(watch, () => matchMedia(WIDE).matches, () => false);

export function DeskSide({ at, label, inert, className, head, children }: { at: "left" | "right"; label: string; inert?: boolean; className?: string; /** Stays while the rest scrolls. */ head?: ReactNode; children: ReactNode }) {
  return (
    <aside data-desk={at} aria-label={label} inert={inert} className={cn("min-w-0", className)}>
      {head && <div className="shrink-0 border-b border-border p-2 max-lg:hidden">{head}</div>}
      <div className="nd-scroll-thin lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:p-3">{children}</div>
    </aside>
  );
}

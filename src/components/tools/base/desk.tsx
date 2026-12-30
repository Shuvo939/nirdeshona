"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * A studio on computers: its own panels at both sides, from the header to the bottom of the screen, and the work
 * between them. While they are there the menu of the tools steps aside (globals.css, "Studios"). A tool that has
 * nothing of its own for a side gets the task page's: the studio's tasks at the left, more tools at the right
 * (`data-desk-spare` in task-view.tsx).
 */
const WIDE = "(min-width: 1024px)";
const watch = (tell: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", tell);
  return () => m.removeEventListener("change", tell);
};
/** Is there room for both panels? On the server and at first: no. */
export const useDesk = () => useSyncExternalStore(watch, () => matchMedia(WIDE).matches, () => false);

type Props = {
  at: "left" | "right"; label: string; inert?: boolean;
  /** How it stands on phones, where it is an ordinary part of the page. */ className?: string;
  /** How its content is laid out. */ body?: string;
  /** Stays while the rest scrolls. */ head?: ReactNode;
  /** The same, at the bottom. */ foot?: ReactNode;
  /** Room for a sheet of paper. */ roomy?: boolean;
  children: ReactNode;
};
export function DeskSide({ at, label, inert, className, body, head, foot, roomy, children }: Props) {
  return (
    <aside data-desk={at} data-roomy={roomy || undefined} aria-label={label} inert={inert} className={cn("min-w-0", className)}>
      {head && <div className="shrink-0 border-b border-border p-2 max-lg:hidden">{head}</div>}
      <div className={cn("nd-scroll-thin lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:p-3", body)}>{children}</div>
      {foot && <div className="shrink-0 border-t border-border p-3 max-lg:hidden">{foot}</div>}
    </aside>
  );
}

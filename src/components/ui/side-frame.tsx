import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const rail = "nd-scroll-thin sticky top-24 hidden max-h-[calc(100dvh-7rem)] flex-col gap-4 overflow-y-auto pb-2";

/**
 * The reading layout outside the community: `left` on large screens, the page in the middle,
 * `right` on wide screens. Same columns as CommunityFrame; the side columns scroll on their own
 * with no visible scrollbar. Phones see only the middle, on a plain white page.
 */
export function SideFrame({ left, right, children, className }: { left?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "feed-canvas feed-canvas--sm mx-auto grid max-w-7xl items-start gap-6 px-4 pb-10 pt-4 sm:pt-6 lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:grid-cols-[14.5rem_minmax(0,1fr)_19rem]",
        className,
      )}
    >
      <aside aria-label="Sidebar" className={cn(rail, "lg:flex")}>{left}</aside>
      <div className="mx-auto w-full min-w-0 max-w-2xl">{children}</div>
      <aside aria-label="Related" className={cn(rail, "xl:flex")}>{right}</aside>
    </div>
  );
}

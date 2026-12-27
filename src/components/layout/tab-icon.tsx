import type { LucideIcon } from "@/components/icons";

import { cn } from "@/lib/utils";

/** A bottom tab: icon with its name under it. The open tab gets a bolder icon and its whole cell shaded, square-cornered, down to the screen's edge. */
export function TabIcon({ icon: Ico, on, label }: { icon: LucideIcon; on: boolean; label: string }) {
  return (
    <>
      <span aria-hidden className={cn("absolute inset-x-0 -bottom-[env(safe-area-inset-bottom)] top-0 transition", on ? "bg-muted" : "group-active:bg-muted")} />
      <span className="relative grid h-7 place-items-center">
        {/* The open tab: a touch bolder and a fuller tint, never so heavy that the small inner lines blot. */}
        <Ico className={cn("size-6", on && "[&_[fill-opacity]]:[fill-opacity:0.32]")} strokeWidth={on ? 2.1 : 1.8} />
      </span>
      {/* Small enough that the longest name (কমিউনিটি) stays inside a 60px tab. */}
      <span className={cn("relative mt-0.5 block w-full truncate px-0.5 text-center text-[10.5px] leading-[1.35]", on ? "font-bold" : "font-medium")}>{label}</span>
    </>
  );
}

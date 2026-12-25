import type { LucideIcon } from "@/components/icons";

import { cn } from "@/lib/utils";

/** A bottom tab: icon with its name under it. The open tab gets a bolder icon, a soft pill and the top line. */
export function TabIcon({ icon: Ico, on, label }: { icon: LucideIcon; on: boolean; label: string }) {
  return (
    <>
      {on && <span aria-hidden className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-foreground" />}
      <span className={cn("grid h-8 w-12 place-items-center rounded-full transition", on ? "bg-foreground/[0.07]" : "group-active:bg-foreground/[0.06]")}>
        {/* The open tab: a touch bolder and a fuller tint, never so heavy that the small inner lines blot. */}
        <Ico className={cn("size-6", on && "[&_[fill-opacity]]:[fill-opacity:0.32]")} strokeWidth={on ? 2.1 : 1.8} />
      </span>
      {/* Small enough that the longest name (কমিউনিটি) stays inside a 60px tab. */}
      <span className={cn("mt-0.5 block w-full truncate px-0.5 text-center text-[10.5px] leading-[1.35]", on ? "font-bold" : "font-medium")}>{label}</span>
    </>
  );
}

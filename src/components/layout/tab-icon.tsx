import type { LucideIcon } from "@/components/icons";

import { cn } from "@/lib/utils";

/** Icon-only tab like Facebook's: outline when idle; the open tab gets a bolder icon, a soft pill and the top line. */
export function TabIcon({ icon: Ico, on }: { icon: LucideIcon; on: boolean }) {
  return (
    <>
      {on && <span aria-hidden className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-foreground" />}
      <span className={cn("grid h-9 w-12 place-items-center rounded-full transition", on ? "bg-foreground/[0.07]" : "group-active:bg-foreground/[0.06]")}>
        <Ico className="size-[26px]" strokeWidth={on ? 2.4 : 1.8} />
      </span>
    </>
  );
}

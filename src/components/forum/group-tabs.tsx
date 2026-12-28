"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * "Your groups" and "More groups", wherever groups are listed (the page, the right column, the row on phones). Someone in no
 * group starts at the second. Both lists arrive with the page, so a tab opens at once.
 */
export function GroupTabs({ mine, more, count, labels, className, aside }: { mine: ReactNode; more: ReactNode; /** How many they are in. */ count: number; labels: { mine: string; others: string }; className?: string; aside?: ReactNode }) {
  const [tab, setTab] = useState<"mine" | "more">(count ? "mine" : "more");
  const button = (k: "mine" | "more", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === k}
      onClick={() => setTab(k)}
      className={cn("min-h-9 min-w-0 flex-1 truncate rounded-full px-3 text-sm font-semibold transition-colors duration-200", tab === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
    >
      {label}
    </button>
  );
  return (
    <div data-group-tabs className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center gap-2">
        <div role="tablist" className="flex min-w-0 flex-1 rounded-full bg-muted p-1">
          {button("mine", labels.mine)}
          {button("more", labels.others)}
        </div>
        {aside}
      </div>
      <div role="tabpanel" hidden={tab !== "mine"} data-groups="mine">
        {mine}
      </div>
      <div role="tabpanel" hidden={tab !== "more"} data-groups="more">
        {more}
      </div>
    </div>
  );
}

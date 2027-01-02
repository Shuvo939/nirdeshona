"use client";

import { useEffect, useState, type ReactNode } from "react";

import { SpendSettings } from "@/components/credits/spend-settings";
import { Bell, ChevronRight, Coins, SlidersHorizontal, Trash2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { readSpend, type Spend } from "@/lib/browser/spend";
import { dishaText } from "@/lib/i18n/disha";
import { cn } from "@/lib/utils";

import { DishaKnown } from "./disha-known";

/** What the menu button in Disha's header opens: the conversations (`children`) and Disha's settings, side by side as tabs. */
export function DishaMenu({ locale, userId, first = "chats", children }: { locale: "bn" | "en"; userId: string; first?: "chats" | "settings"; children: ReactNode }) {
  const T = dishaText(locale).menu;
  const [tab, setTab] = useState<"chats" | "settings">(first);
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-disha-menu>
      <div role="tablist" aria-label={T.open} className="mx-4 mt-3 grid shrink-0 grid-cols-2 gap-1 rounded-full bg-muted p-1">
        {(["chats", "settings"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("h-10 rounded-full text-sm font-semibold transition md:h-9", tab === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            {T[k]}
          </button>
        ))}
      </div>
      {tab === "chats" ? children : <DishaSettings locale={locale} userId={userId} />}
    </div>
  );
}

function DishaSettings({ locale, userId }: { locale: "bn" | "en"; userId: string }) {
  const T = dishaText(locale).menu;
  /** undefined: on its way; null: couldn't be had. */
  const [choice, setChoice] = useState<Spend | null | undefined>(undefined);
  useEffect(() => {
    const stop = new AbortController();
    void readSpend(stop.signal).then((c) => !stop.signal.aborted && setChoice(c));
    return () => stop.abort();
  }, []);
  const rows = [
    { href: `/${locale}/account?tab=usage`, label: T.usage, Icon: Coins },
    { href: `/${locale}/account?tab=customize`, label: T.interests, Icon: SlidersHorizontal },
    { href: `/${locale}/account?tab=alerts`, label: T.alerts, Icon: Bell },
    { href: `/${locale}/dashboard/trash`, label: T.trash, Icon: Trash2 },
  ];
  return (
    <div role="tabpanel" className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4">
      <DishaKnown locale={locale} userId={userId} />
      {choice ? (
        <SpendSettings lang={locale} first={choice} className="" />
      ) : choice === null ? (
        <p role="status" className="rounded-2xl bg-warning-soft px-3.5 py-2.5 text-sm">{T.failed}</p>
      ) : (
        <div className="flex flex-col gap-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      )}
      <ul className="mt-5 divide-y divide-border border-t border-border">
        {rows.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link href={href} className="flex min-h-12 items-center gap-3 text-[15px] font-medium hover:underline">
              <Icon className="size-4.5 text-muted-foreground" />
              <span className="flex-1">{label}</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import { CircleHelp, House, LayoutGrid, Mail, MessageCircleQuestion } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";

import { HELP_TAB_EVENT, openHelpTab } from "./help-tabs";

import { openSathi } from "@/components/help/open-sathi";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

type Labels = { home: string; topics: string; ask: string; contact: string; faq: string };

/**
 * The help centre's sections: across the top on computers, as a chip row under the header on phones.
 */
export function HelpNav({ locale, labels, variant }: { locale: string; labels: Labels; variant: "top" | "row" }) {
  const path = (usePathname() ?? "").replace(/^\/(bn|en)(?=\/|$)/, "");
  // On /help these are tabs (switched in place, the address stays); elsewhere they open /help on that tab.
  const [tab, setTab] = useState("home");
  useEffect(() => {
    const on = (e: Event) => setTab((e as CustomEvent<string>).detail);
    window.addEventListener(HELP_TAB_EVENT, on);
    return () => window.removeEventListener(HELP_TAB_EVENT, on);
  }, []);
  const atHome = path === "/help";
  const items = [
    { key: "home", to: "/help", icon: House, on: atHome && tab === "home" },
    { key: "topics", to: "/help", icon: LayoutGrid, on: (atHome && tab === "topics") || /^\/help\/./.test(path) },
    { key: "faq", to: "/help", icon: CircleHelp, on: atHome && tab === "faq" },
    // Sathi opens as a chat popup (it has no page or tab of its own).
    { key: "ask", to: "/help", icon: MessageCircleQuestion, on: false },
    { key: "contact", to: "/help", icon: Mail, on: atHome && tab === "contact" },
  ] as const;
  const go = (key: string) => (e: MouseEvent) => {
    if (key === "ask") {
      e.preventDefault();
      openSathi();
      return;
    }
    if (atHome) e.preventDefault();
    openHelpTab(key);
  };

  if (variant === "top") {
    return (
      <nav aria-label={labels.home} className="hidden items-center gap-1 md:flex">
        {items.map((i) => (
          <Link
            key={i.key}
            href={`/${locale}${i.to}`}
            onClick={go(i.key)}
            aria-current={i.on ? "page" : undefined}
            className={cn(
              "rounded-full px-3.5 py-2 text-sm font-semibold transition",
              i.on ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {labels[i.key]}
          </Link>
        ))}
      </nav>
    );
  }

  // Phones: a chip row under the header, like the community's sections; the bottom bar is the site's.
  return (
    <nav aria-label={labels.home} className="border-b border-border bg-background/95 md:hidden print:hidden">
      <div className="flex gap-1.5 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
        {items.map((i) => {
          const Ico = i.icon;
          return (
            <Link
              key={i.key}
              href={`/${locale}${i.to}`}
              onClick={go(i.key)}
              aria-current={i.on ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
                i.on ? "bg-primary text-primary-foreground" : i.key === "ask" ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Ico className="size-4" /> {labels[i.key]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

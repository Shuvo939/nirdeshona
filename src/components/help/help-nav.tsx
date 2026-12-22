"use client";

import { House, LayoutGrid, Mail, MessageCircleQuestion } from "lucide-react";
import { usePathname } from "next/navigation";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

type Labels = { home: string; topics: string; ask: string; contact: string };

/**
 * The help centre's sections: across the top on computers, as a chip row under the header on phones.
 */
export function HelpNav({ locale, labels, variant }: { locale: string; labels: Labels; variant: "top" | "row" }) {
  const path = (usePathname() ?? "").replace(/^\/(bn|en)(?=\/|$)/, "");
  const items = [
    { key: "home", to: "/help", icon: House, on: path === "/help" },
    { key: "topics", to: "/help#topics", icon: LayoutGrid, on: /^\/help\/(?!ask)/.test(path) },
    { key: "ask", to: "/help/ask", icon: MessageCircleQuestion, on: path.startsWith("/help/ask") },
    { key: "contact", to: "/contact?topic=support", icon: Mail, on: false },
  ] as const;

  if (variant === "top") {
    return (
      <nav aria-label={labels.home} className="hidden items-center gap-1 md:flex">
        {items.map((i) => (
          <Link
            key={i.key}
            href={`/${locale}${i.to}`}
            aria-current={i.on ? "page" : undefined}
            className={cn(
              "rounded-full px-3.5 py-2 text-sm font-semibold transition",
              i.key === "ask" ? "bg-primary text-primary-foreground hover:opacity-90" : i.on ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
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

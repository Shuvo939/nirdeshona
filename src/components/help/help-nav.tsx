"use client";

import { House, LayoutGrid, Mail, MessageCircleQuestion } from "lucide-react";
import { usePathname } from "next/navigation";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

type Labels = { home: string; topics: string; ask: string; contact: string };

/**
 * The help centre's sections: across the top on computers, as a bottom bar on phones (for
 * everyone, signed in or not). The chat page hides the bottom bar; it has its own composer there.
 */
export function HelpNav({ locale, labels, variant }: { locale: string; labels: Labels; variant: "top" | "bottom" }) {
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

  if (path.startsWith("/help/ask")) return null;
  return (
    <>
      <div aria-hidden className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav aria-label={labels.home} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md print:hidden md:hidden">
        <div className="mx-auto grid h-[3.75rem] max-w-md grid-cols-4">
          {items.map((i) => {
            const Ico = i.icon;
            const ask = i.key === "ask";
            return (
              <Link
                key={i.key}
                href={`/${locale}${i.to}`}
                aria-current={i.on ? "page" : undefined}
                className={cn("relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", i.on || ask ? "text-foreground" : "text-muted-foreground")}
              >
                {i.on && <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-foreground" />}
                {ask ? (
                  <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Ico className="size-[18px]" />
                  </span>
                ) : (
                  <Ico className="size-[23px]" strokeWidth={i.on ? 2.3 : 1.9} />
                )}
                {labels[i.key]}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

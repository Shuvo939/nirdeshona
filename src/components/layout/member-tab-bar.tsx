"use client";

import { BookOpenText, ClipboardCheck, House, Repeat } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { MessagesTab } from "@/components/messages/messages-button";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

type Labels = { home: string; exams: string; review: string; feed: string; messages: string };

const TABS = [
  { key: "home", to: "", icon: House, match: (p: string) => p === "" || p === "/me" },
  { key: "exams", to: "/exams", icon: ClipboardCheck, match: (p: string) => p.startsWith("/exams") },
  { key: "review", to: "/study", icon: Repeat, match: (p: string) => p.startsWith("/study") },
  { key: "feed", to: "/community", icon: BookOpenText, match: (p: string) => p.startsWith("/community") || p.startsWith("/blog") },
] as const;

/**
 * Phones, signed in: an app-style tab bar at the bottom of the main site (home, exams, revision,
 * feed, messages, menu), like the community's. Guests keep the plain site. A spacer keeps the footer clear.
 */
export function MemberTabBar({ locale, labels, menu }: { locale: string; labels: Labels; menu: ReactNode }) {
  const { user } = useAccount();
  const path = usePathname().replace(/^\/(bn|en)(?=\/|$)/, "");
  if (!user) return null;
  return (
    <>
      <div aria-hidden className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav aria-label={labels.home} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md print:hidden md:hidden">
        <div className="mx-auto grid h-[3.75rem] max-w-md grid-cols-6">
          {TABS.map((t) => {
            const on = t.match(path);
            const Ico = t.icon;
            return (
              <Link
                key={t.key}
                href={`/${locale}${t.to}`}
                data-tour={`tab-${t.key}`}
                aria-current={on ? "page" : undefined}
                className={cn("relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", on ? "text-foreground" : "text-muted-foreground")}
              >
                {on && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-foreground" />}
                <Ico className="size-[23px]" strokeWidth={on ? 2.3 : 1.9} />
                {labels[t.key]}
              </Link>
            );
          })}
          <MessagesTab locale={locale === "en" ? "en" : "bn"} label={labels.messages} />
          {menu}
        </div>
      </nav>
    </>
  );
}

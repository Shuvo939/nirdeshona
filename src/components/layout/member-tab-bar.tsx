"use client";

import { BookOpenText, ClipboardCheck, GraduationCap, House, Repeat } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { MessagesTab } from "@/components/messages/messages-button";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

type Labels = { home: string; guestHome: string; exams: string; courses: string; review: string; feed: string; messages: string };

const HOME = { key: "home", to: "", icon: House, match: (p: string) => p === "" || p === "/me" } as const;
const EXAMS = { key: "exams", to: "/exams", icon: ClipboardCheck, match: (p: string) => p.startsWith("/exams") } as const;
const FEED = { key: "feed", to: "/community", icon: BookOpenText, match: (p: string) => p.startsWith("/community") || p.startsWith("/blog") } as const;
/** Members: home, exams, revision, feed (+ messages, menu). */
const MEMBER = [HOME, EXAMS, { key: "review", to: "/study", icon: Repeat, match: (p: string) => p.startsWith("/study") }, FEED] as const;
/** Guests: home, exams, courses, feed (+ menu). */
const GUEST = [HOME, EXAMS, { key: "courses", to: "/courses", icon: GraduationCap, match: (p: string) => p.startsWith("/courses") }, FEED] as const;

/**
 * Phones: an app-style tab bar at the bottom of the main site, for everyone — members get
 * home, exams, revision, feed, messages and the menu; guests home, exams, courses, feed and the menu.
 * Same height either way, so nothing moves when the account arrives. A spacer keeps the footer clear.
 */
export function MemberTabBar({ locale, labels, menu }: { locale: string; labels: Labels; menu: ReactNode }) {
  const { user } = useAccount();
  const path = usePathname().replace(/^\/(bn|en)(?=\/|$)/, "");
  const tabs = user ? MEMBER : GUEST;
  return (
    <>
      <div aria-hidden className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav aria-label={labels.home} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md print:hidden md:hidden">
        <div className={cn("mx-auto grid h-[3.75rem] max-w-md", user ? "grid-cols-6" : "grid-cols-5")}>
          {tabs.map((t) => {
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
                {t.key === "home" && !user ? labels.guestHome : labels[t.key]}
              </Link>
            );
          })}
          {user && <MessagesTab locale={locale === "en" ? "en" : "bn"} label={labels.messages} />}
          {menu}
        </div>
      </nav>
    </>
  );
}

"use client";

import { BookOpenText, Home, MessageCircleQuestion, UsersRound } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { MessagesTab } from "@/components/messages/messages-button";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

import { SOCIAL_TABS, stripLocale, type SocialTabKey } from "./nav";

export const TAB_ICONS: Record<SocialTabKey, typeof Home> = { feed: Home, qa: MessageCircleQuestion, groups: UsersRound, blog: BookOpenText };

type Labels = Record<SocialTabKey, string>;

function useActive(): SocialTabKey | null {
  const path = stripLocale(usePathname());
  return SOCIAL_TABS.find((t) => t.match(path))?.key ?? null;
}

/** Desktop: icon tabs in the middle of the community header, with an underline on the active one. */
export function SocialTabs({ locale, labels }: { locale: string; labels: Labels }) {
  const active = useActive();
  return (
    <nav aria-label={labels.feed} className="flex h-full items-stretch gap-1">
      {SOCIAL_TABS.map((t) => {
        const Ico = TAB_ICONS[t.key];
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={`/${locale}${t.href}`}
            aria-current={on ? "page" : undefined}
            title={labels[t.key]}
            className={cn("group relative flex w-[5.5rem] items-center justify-center xl:w-28", on ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            <span className={cn("flex h-11 w-full items-center justify-center gap-2 rounded-xl transition", !on && "group-hover:bg-foreground/[0.05]")}>
              <Ico className="size-[22px]" strokeWidth={on ? 2.3 : 1.9} />
              <span className="hidden text-sm font-semibold xl:inline">{labels[t.key]}</span>
            </span>
            {on && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-foreground" />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Phones: a fixed tab bar at the bottom (the community has no footer). `menu` is the site menu button. */
export function SocialTabBar({ locale, labels, messages, menu }: { locale: string; labels: Labels; messages: string; menu: ReactNode }) {
  const active = useActive();
  const { user } = useAccount();
  return (
    <nav
      aria-label={labels.feed}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md print:hidden md:hidden"
    >
      <div className={cn("mx-auto grid h-[3.75rem] max-w-md", user ? "grid-cols-6" : "grid-cols-5")}>
        {SOCIAL_TABS.map((t) => {
          const Ico = TAB_ICONS[t.key];
          const on = active === t.key;
          return (
            <Link
              key={t.key}
              href={`/${locale}${t.href}`}
              aria-current={on ? "page" : undefined}
              className={cn("relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", on ? "text-foreground" : "text-muted-foreground")}
            >
              {on && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-foreground" />}
              <Ico className="size-[23px]" strokeWidth={on ? 2.3 : 1.9} />
              {labels[t.key]}
            </Link>
          );
        })}
        <MessagesTab locale={locale === "en" ? "en" : "bn"} label={messages} />
        {menu}
      </div>
    </nav>
  );
}

/** The side menu's community links, highlighted like the tabs. */
export function SocialSideLinks({ locale, labels, chips }: { locale: string; labels: Labels; chips: string[] }) {
  const active = useActive();
  return (
    <>
      {SOCIAL_TABS.map((t, i) => {
        const Ico = TAB_ICONS[t.key];
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={`/${locale}${t.href}`}
            aria-current={on ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]", on && "bg-foreground/[0.06] font-semibold")}
          >
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", chips[i % chips.length])}>
              <Ico className="size-4" />
            </span>
            {labels[t.key]}
          </Link>
        );
      })}
    </>
  );
}

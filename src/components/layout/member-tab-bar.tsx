"use client";

import { House, MessageCircle } from "@/components/icons";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { TAB_DEST } from "@/components/account/catalog";
import { usePrefs } from "@/components/account/prefs-provider";
import { MessagesTab } from "@/components/messages/messages-button";

import { ProfileIcon } from "@/components/icons/nd-icons";
import { TabIcon } from "@/components/layout/tab-icon";
import Link from "@/components/ui/link";
import { cn, href } from "@/lib/utils";

type Labels = { home: string; guestHome: string; feed: string; messages: string; login: string; profile: string; items: Record<string, string> };

const HOME = { key: "home", to: "", icon: House, match: (p: string) => p === "" || p === "/me" } as const;
const tab = (k: "study" | "feed" | "exams" | "courses") => ({ key: k, to: TAB_DEST[k].to, icon: TAB_DEST[k].icon, match: TAB_DEST[k].match! });
/** Everyone: home · study · community · exams; members then get messages and their profile (the middle three are theirs to swap in Customise), guests courses and sign in. */
const DEFAULT = [HOME, tab("study"), tab("feed"), tab("exams")];
const COURSES = tab("courses");

/** A guest's last two tabs: courses and sign in. */
function GuestTail({ locale, path, labels }: { locale: string; path: string; labels: Labels }) {
  const l = locale === "en" ? "en" : "bn";
  const coursesOn = COURSES.match(path);
  return (
    <>
      <Link href={href(l, COURSES.to)} aria-label={labels.items.courses} title={labels.items.courses} aria-current={coursesOn ? "page" : undefined} className={cn("group relative flex min-w-0 flex-col items-center justify-center", coursesOn ? "text-foreground" : "text-muted-foreground")}>
        <TabIcon icon={COURSES.icon} on={coursesOn} label={labels.items.courses} />
      </Link>
      <Link href={href(l, "/login")} aria-label={labels.login} title={labels.login} className="group relative flex min-w-0 flex-col items-center justify-center text-muted-foreground">
        <TabIcon icon={ProfileIcon} on={path.startsWith("/login")} label={labels.login} />
      </Link>
    </>
  );
}

/**
 * Phones: an app-style tab bar at the bottom of the main site, for everyone: home, study, community
 * and exams, and messages for members (whose middle three are theirs to choose; the menu is in the top header).
 * Same height either way, so nothing moves when the account arrives. A spacer keeps the footer clear.
 */
export function MemberTabBar({ locale, labels }: { locale: string; labels: Labels }) {
  const { user, status } = useAccount();
  // Until the account arrives, a member (hint cookie → html[data-account]) already gets five tabs and the member labels.
  const guessing = !user && status === "loading";
  const { prefs, ready } = usePrefs();
  const raw = usePathname().replace(/^\/(bn|en)(?=\/|$)/, "");
  // On blog.nirdeshona.com the address has no "/blog" (/bn/education): every page there is the blog's.
  const [blogHost, setBlogHost] = useState(false);
  useEffect(() => queueMicrotask(() => setBlogHost(window.location.hostname.startsWith("blog."))), []);
  const path = blogHost ? `/blog${raw}` : raw;
  // Members: home, their three chosen tabs (Customise), messages, profile. Until their choice loads, the defaults.
  const mine = ready
    ? [HOME, ...prefs.tabs.map((k) => ({ key: k, to: TAB_DEST[k].to, icon: TAB_DEST[k].icon, match: TAB_DEST[k].match ?? ((p: string) => p === TAB_DEST[k].to) }))]
    : DEFAULT;
  const tabs: readonly { key: string; to: string; icon: typeof House; match: (p: string) => boolean }[] = user ? mine : DEFAULT;
  const activeKey = !user && COURSES.match(path) ? undefined : tabs.filter((t) => t.match(path)).sort((a, b) => b.to.length - a.to.length || (a.key === "study" ? 1 : -1))[0]?.key;
  // Profile covers the rest of the dashboard and the settings; a dashboard page that belongs to a tab (results → Study) lights that tab.
  const profileOn = (path.startsWith("/dashboard") || path.startsWith("/account")) && !activeKey;
  return (
    <>
      <div aria-hidden data-tabbar className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav data-tabbar aria-label={labels.home} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md print:hidden md:hidden">
        <div className={cn("mx-auto grid h-[3.75rem] max-w-lg", "grid-cols-6")}>
          {tabs.map((t) => {
            // When two tabs match (Study and Exams on /exams), the more specific one wins.
            const on = t.key === activeKey;
            const name = t.key === "home" ? (user ? labels.home : labels.guestHome) : t.key === "feed" ? labels.feed : labels.items[t.key];
            return (
              <Link
                key={t.key}
                href={href(locale === "en" ? "en" : "bn", t.to || "/")}
                data-tour={`tab-${t.key}`}
                aria-current={on ? "page" : undefined}
                aria-label={name}
                title={name}
                className={cn("group relative flex min-w-0 flex-col items-center justify-center", on ? "text-foreground" : "text-muted-foreground")}
              >
                <TabIcon icon={t.icon} on={on} label={name} />
              </Link>
            );
          })}
          {/* The last two: messages, then your profile (avatar, like Facebook) — guests get courses and sign in. */}
          {user ? (
            <>
              <MessagesTab locale={locale === "en" ? "en" : "bn"} label={labels.messages} />
              <Link href={href(locale === "en" ? "en" : "bn", "/dashboard/profile")} data-tour="tab-profile" aria-label={labels.profile} title={labels.profile} aria-current={profileOn ? "page" : undefined} className={cn("group relative flex min-w-0 flex-col items-center justify-center", profileOn ? "text-foreground" : "text-muted-foreground")}>
                <TabIcon icon={ProfileIcon} on={profileOn} label={labels.profile} />
              </Link>
            </>
          ) : guessing ? (
            <>
              <span aria-hidden className="relative hidden min-w-0 flex-col items-center justify-center text-muted-foreground [html[data-account=in]_&]:flex">
                <TabIcon icon={MessageCircle} on={false} label={labels.messages} />
              </span>
              <span aria-hidden className="hidden min-w-0 flex-col items-center justify-center text-muted-foreground [html[data-account=in]_&]:flex">
                <TabIcon icon={ProfileIcon} on={false} label={labels.profile} />
              </span>
              <span className="contents [html[data-account=in]_&]:hidden">
                <GuestTail locale={locale} path={path} labels={labels} />
              </span>
            </>
          ) : (
            <GuestTail locale={locale} path={path} labels={labels} />
          )}
        </div>
      </nav>
    </>
  );
}

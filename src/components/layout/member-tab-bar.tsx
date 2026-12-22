"use client";

import { CircleUserRound, House } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { TAB_DEST } from "@/components/account/catalog";
import { usePrefs } from "@/components/account/prefs-provider";
import { UserMenu, type UserMenuLabels } from "@/components/layout/user-menu";
import { TabIcon } from "@/components/layout/tab-icon";
import Link from "@/components/ui/link";
import { cn, href } from "@/lib/utils";

type Labels = { home: string; guestHome: string; feed: string; messages: string; login: string; items: Record<string, string>; menu: UserMenuLabels };

const HOME = { key: "home", to: "", icon: House, match: (p: string) => p === "" || p === "/me" } as const;
const tab = (k: "study" | "feed" | "blog" | "qa") => ({ key: k, to: TAB_DEST[k].to, icon: TAB_DEST[k].icon, match: TAB_DEST[k].match! });
/** Everyone: home · study · community · blog · Q&A, then the account (members can swap the middle four in Customise). */
const DEFAULT = [HOME, tab("study"), tab("feed"), tab("blog"), tab("qa")];


/**
 * Phones: an app-style tab bar at the bottom of the main site, for everyone: home, study, community
 * and blog, and messages for members (whose middle three are theirs to choose; the menu is in the top header).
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
  // Members: home, their three chosen tabs (Customise), messages. Until their choice loads, the defaults.
  const mine = ready
    ? [HOME, ...prefs.tabs.map((k) => ({ key: k, to: TAB_DEST[k].to, icon: TAB_DEST[k].icon, match: TAB_DEST[k].match ?? ((p: string) => p === TAB_DEST[k].to) }))]
    : DEFAULT;
  const tabs: readonly { key: string; to: string; icon: typeof House; match: (p: string) => boolean }[] = user ? mine : DEFAULT;
  return (
    <>
      <div aria-hidden data-tabbar className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav data-tabbar aria-label={labels.home} className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md print:hidden md:hidden">
        <div className={cn("mx-auto grid h-[3.75rem] max-w-lg", "grid-cols-6")}>
          {tabs.map((t) => {
            const on = t.match(path);
            // No words under the icons (like Facebook); the name stays for screen readers and as a tooltip.
            const name = t.key === "home" ? (user ? labels.home : labels.guestHome) : t.key === "feed" ? labels.feed : labels.items[t.key];
            return (
              <Link
                key={t.key}
                href={href(locale === "en" ? "en" : "bn", t.to || "/")}
                data-tour={`tab-${t.key}`}
                aria-current={on ? "page" : undefined}
                aria-label={name}
                title={name}
                className={cn("group relative flex items-center justify-center", on ? "text-foreground" : "text-muted-foreground")}
              >
                <TabIcon icon={t.icon} on={on} />
              </Link>
            );
          })}
          {/* Last tab: the account (members: avatar menu; guests: sign in). Messages are in the top header. */}
          {user ? (
            <UserMenu user={user} locale={locale} labels={labels.menu} placement="tab" active={path.startsWith("/account") || path.startsWith("/u/")} />
          ) : guessing ? (
            <span aria-hidden className="flex items-center justify-center">
              <span className="size-[30px] animate-pulse rounded-full bg-muted" />
            </span>
          ) : (
            <Link href={href(locale === "en" ? "en" : "bn", "/login")} aria-label={labels.login} title={labels.login} className="group relative flex items-center justify-center text-muted-foreground">
              <TabIcon icon={CircleUserRound} on={path.startsWith("/login")} />
            </Link>
          )}
        </div>
      </nav>
    </>
  );
}

"use client";

import { House } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { TAB_DEST } from "@/components/account/catalog";
import { usePrefs } from "@/components/account/prefs-provider";
import { MessagesTab } from "@/components/messages/messages-button";
import Link from "@/components/ui/link";
import { cn, href } from "@/lib/utils";

type Labels = { home: string; guestHome: string; feed: string; messages: string; items: Record<string, string> };

const HOME = { key: "home", to: "", icon: House, match: (p: string) => p === "" || p === "/me" } as const;
const tab = (k: "study" | "feed" | "blog") => ({ key: k, to: TAB_DEST[k].to, icon: TAB_DEST[k].icon, match: TAB_DEST[k].match! });
/** Everyone: home · study · community · blog (members add messages; they can swap the middle three in Customise). */
const DEFAULT = [HOME, tab("study"), tab("feed"), tab("blog")];

/**
 * Phones: an app-style tab bar at the bottom of the main site, for everyone: home, study, community
 * and blog, and messages for members (whose middle three are theirs to choose; the menu is in the top header).
 * Same height either way, so nothing moves when the account arrives. A spacer keeps the footer clear.
 */
export function MemberTabBar({ locale, labels }: { locale: string; labels: Labels }) {
  const { user } = useAccount();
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
        <div className={cn("mx-auto grid h-[3.75rem] max-w-md", user ? "grid-cols-5" : "grid-cols-4")}>
          {tabs.map((t) => {
            const on = t.match(path);
            const Ico = t.icon;
            return (
              <Link
                key={t.key}
                href={href(locale === "en" ? "en" : "bn", t.to || "/")}
                data-tour={`tab-${t.key}`}
                aria-current={on ? "page" : undefined}
                className={cn("relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", on ? "text-foreground" : "text-muted-foreground")}
              >
                {on && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-foreground" />}
                <Ico className="size-[23px]" strokeWidth={on ? 2.3 : 1.9} />
                {t.key === "home" ? (user ? labels.home : labels.guestHome) : t.key === "feed" ? labels.feed : labels.items[t.key]}
              </Link>
            );
          })}
          {user && <MessagesTab locale={locale === "en" ? "en" : "bn"} label={labels.messages} />}
        </div>
      </nav>
    </>
  );
}

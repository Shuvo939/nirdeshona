"use client";

import { LogIn } from "lucide-react";
import Link from "next/link";

import { useAccount } from "@/components/account/account-provider";
import { NotificationBell } from "@/components/community/notification-bell";
import type { Locale } from "@/lib/i18n/config";

import { UserMenu } from "./user-menu";

type Labels = {
  login: string;
  dashboard: string;
  profile: string;
  admin: string;
  logout: string;
  notifications: { title: string; empty: string; markAll: string };
};

/**
 * Right side of the header: bell + avatar menu, or the login button.
 * The page itself is cached for everyone; the account arrives from /api/me.
 * Before that, CSS (html[data-account]) picks the login button or a placeholder, so nothing jumps.
 */
export function HeaderAccount({ locale, labels }: { locale: Locale; labels: Labels }) {
  const { status, user } = useAccount();
  const base = `/${locale}`;

  if (status === "ready" && user) {
    return (
      <>
        <NotificationBell key={user.id} locale={locale} unread={user.unread} labels={labels.notifications} />
        <UserMenu
          name={user.name}
          image={user.image}
          links={[
            { href: `${base}/dashboard`, label: labels.dashboard },
            { href: `${base}/account`, label: labels.profile },
            ...(user.teacher ? [{ href: `${base}/admin`, label: labels.admin }] : []),
          ]}
          logoutLabel={labels.logout}
          homeHref={base}
        />
      </>
    );
  }

  return (
    <>
      {status === "loading" && <span aria-hidden className="acct-skel ml-0.5 size-9 animate-pulse rounded-full bg-muted" />}
      <Link
        href={`${base}/login`}
        aria-label={labels.login}
        className={`${status === "loading" ? "acct-out " : ""}ml-1 inline-flex size-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-brand-deep sm:size-auto sm:rounded-full sm:px-4 sm:py-2 dark:hover:bg-primary/85`}
      >
        <LogIn className="size-4 sm:hidden" />
        <span className="hidden sm:inline">{labels.login}</span>
      </Link>
    </>
  );
}

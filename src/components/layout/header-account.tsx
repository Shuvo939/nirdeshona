"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { Bell, LogIn, MessageCircle } from "lucide-react";
import Link from "@/components/ui/link";

import { useAccount } from "@/components/account/account-provider";
import { NotificationBell } from "@/components/community/notification-bell";
import { MessagesButton } from "@/components/messages/messages-button";
import type { Locale } from "@/lib/i18n/config";

import { UserMenu, type UserMenuLabels } from "./user-menu";

type Labels = {
  login: string;
  menu: UserMenuLabels;
  messages: string;
  notifications: { title: string; empty: string; markAll: string; viewAll?: string };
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
        <MessagesButton locale={locale} label={labels.messages} />
        {/* Phones: the account lives in the bottom bar's last tab; the header ends with messages. */}
        <div className="hidden md:block">
          <UserMenu user={user} locale={locale} labels={labels.menu} />
        </div>
      </>
    );
  }

  return (
    <>
      {status === "loading" && (
        <>
          {/* A member's messages and bell icons stand in place at once (same size as the real ones), so nothing pops in. */}
          <span aria-hidden className={`${HEADER_BTN} hidden [html[data-account=in]_&]:grid`}>
            <Bell className={HEADER_ICON} />
          </span>
          <span aria-hidden className={`${HEADER_BTN} hidden [html[data-account=in]_&]:grid`}>
            <MessageCircle className={HEADER_ICON} />
          </span>
          <span className="hidden md:contents">
            <span aria-hidden className="acct-skel ml-0.5 size-10 animate-pulse rounded-xl bg-muted" />
          </span>
        </>
      )}
      <Link
        href={`${base}/login`}
        aria-label={labels.login}
        className={`${status === "loading" ? "acct-out " : ""}ml-1 inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-card px-3 text-sm font-semibold transition  sm:px-4`}
      >
        <LogIn className="size-4" />
        <span>{labels.login}</span>
      </Link>
    </>
  );
}

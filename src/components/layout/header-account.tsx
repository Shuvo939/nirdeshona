"use client";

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
        <MessagesButton locale={locale} label={labels.messages} />
        <NotificationBell key={user.id} locale={locale} unread={user.unread} labels={labels.notifications} />
        <UserMenu user={user} locale={locale} labels={labels.menu} />
      </>
    );
  }

  return (
    <>
      {status === "loading" && (
        <>
          {/* A member's messages and bell icons stand in place at once (same size as the real ones), so nothing pops in. */}
          <span aria-hidden className="hidden size-10 place-items-center rounded-xl text-foreground/75 md:[html[data-account=in]_&]:grid">
            <MessageCircle className="size-[1.15rem]" />
          </span>
          <span aria-hidden className="hidden size-9 place-items-center rounded-xl text-foreground/75 sm:size-10 [html[data-account=in]_&]:grid">
            <Bell className="size-[1.15rem]" />
          </span>
          <span aria-hidden className="acct-skel ml-0.5 size-10 animate-pulse rounded-xl bg-muted" />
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

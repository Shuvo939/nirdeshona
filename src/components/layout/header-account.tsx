"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { Bell, LogIn, MessageCircle } from "@/components/icons";
import Link from "@/components/ui/link";

import { useAccount } from "@/components/account/account-provider";
import { NotificationBell } from "@/components/community/notification-bell";
import { MessagesButton } from "@/components/messages/messages-button";
import { LangSwitch } from "@/components/layout/lang-switch";
import type { Locale } from "@/lib/i18n/config";
import type { ReactNode } from "react";

import { UserMenu, type UserMenuLabels } from "./user-menu";

type Labels = {
  login: string;
  language: string;
  menu: UserMenuLabels;
  messages: string;
  notifications: { title: string; empty: string; markAll: string; viewAll?: string };
};

/**
 * Right side of the header: bell + avatar menu, or the login button.
 * The page itself is cached for everyone; the account arrives from /api/me.
 * Before that, CSS (html[data-account]) picks the login button or a placeholder, so nothing jumps.
 */
export function HeaderAccount({ locale, labels, beforeAvatar, messages }: { locale: Locale; labels: Labels; beforeAvatar?: ReactNode; /** The page has no bottom tab bar: phones get the messages button here too. */ messages?: boolean }) {
  const { status, user } = useAccount();
  const base = `/${locale}`;

  if (status === "ready" && user) {
    return (
      <>
        <NotificationBell key={user.id} locale={locale} unread={user.unread} labels={labels.notifications} />
        {/* Phones have messages in the bottom bar; the language switch is inside the avatar menu. */}
        <span className={messages ? "contents" : "hidden md:contents"}>
          <MessagesButton locale={locale} label={labels.messages} />
        </span>
        {/* A page's own menu (docs, help, dashboard) goes here, so the account always sits at the far right. */}
        {beforeAvatar}
        <UserMenu user={user} locale={locale} labels={labels.menu} />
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
          <span aria-hidden className={`${HEADER_BTN} hidden ${messages ? "[html[data-account=in]_&]:grid" : "md:[html[data-account=in]_&]:grid"}`}>
            <MessageCircle className={HEADER_ICON} />
          </span>
        </>
      )}
      {/* Guests: the language switch (members find it in their avatar menu). */}
      <span className={status === "loading" ? "acct-out contents" : "contents"}>
        <LangSwitch locale={locale} label={labels.language} />
      </span>
      {/* The page's menu: before the avatar placeholder for members, before the login button for guests. */}
      {beforeAvatar}
      {status === "loading" && <span aria-hidden className="acct-skel me-skel ml-0.5 size-10 rounded-full bg-muted" />}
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

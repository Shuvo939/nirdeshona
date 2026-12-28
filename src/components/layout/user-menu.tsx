"use client";

import { ArrowUpRight, Award, Bell, Bookmark, BookmarkCheck, Building2, ChartNoAxesColumn, ChevronRight, Coins, Flag, GraduationCap, LayoutDashboard, LifeBuoy, LogOut, IdCard, MessageCircle, NotebookPen, PenLine, ShieldCheck, Shuffle, UserRound, Sparkles, ClipboardCheck } from "@/components/icons";
import Link from "@/components/ui/link";
import { useEffect, useRef, useState } from "react";

import type { Me } from "@/components/account/account-provider";
import { ThemeMenu, type ThemeLabels } from "@/components/theme/theme";
import { LangSwitch } from "@/components/layout/lang-switch";

const toggleBtn = "grid size-11 place-items-center rounded-2xl border border-border bg-card text-foreground/85 transition hover:bg-muted hover:text-foreground";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import { UserAvatar } from "@/components/ui/user-avatar";
import { authClient } from "@/lib/auth/client";
import { clearOffline } from "@/lib/offline";
import { forgetAccountStorage } from "@/lib/account-storage";
import { disablePush } from "@/components/messages/push-prompt";
import { profileHref } from "@/lib/profile/link";
import { cn } from "@/lib/utils";


export type UserMenuLabels = {
  myAccount: string;
  dashboard: string;
  dashboardDesc: string;
  profile: string;
  profileDesc: string;
  admin: string;
  adminDesc: string;
  support: string;
  supportDesc: string;
  logout: string;
  logoutTitle: string;
  logoutText: string;
  cancel: string;
  close: string;
  roles: Record<string, string>;
  more: {
    publicProfile: string;
    notes: string;
    courses: string;
    results: string;
    saved: string;
    certificates: string;
    institutions: string;
    profile: string;
    security: string;
    savedQ: string;
    practice: string;
    writing: string;
    notifications: string;
    messages: string;
    admin: string;
    help: string;
    report: string;
    preferences: string;
    tabLearn: string;
    tabAccount: string;
    tabMore: string;
    adminDesc: string;
    studio: string;
    studioDesc: string;
    work: string;
    workDesc: string;
    memberRoles: Record<string, string>;
  };
  theme: ThemeLabels;
  language: string;
};

type MenuTab = "learn" | "account" | "more";

/** Avatar button → account card (web.nirdeshona.com style): shortcuts, settings, preferences, confirm-before-logout. */
export function UserMenu({ user, locale, labels }: { user: Me; locale: string; labels: UserMenuLabels }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [tab, setTab] = useState<MenuTab>("learn");
  // AI credits left: asked for each time the menu opens, so pages don't pay for it.
  const [credits, setCredits] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const base = `/${locale}`;
  const M = labels.more;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const c = new AbortController();
    fetch("/api/credits", { signal: c.signal }).then((r) => (r.ok ? r.json() : null)).then((r: { left: number } | null) => r && setCredits(r.left)).catch(() => {});
    return () => c.abort();
  }, [open]);

  const tiles = [
    { href: `${base}/dashboard`, icon: LayoutDashboard, label: labels.dashboard },
    { href: `${base}/dashboard/courses`, icon: GraduationCap, label: M.courses },
    { href: `${base}/dashboard/results`, icon: ChartNoAxesColumn, label: M.results },
    { href: `${base}/dashboard/saved`, icon: Bookmark, label: M.saved },
  ];
  // Grouped like the phone menu: a few rows per tab instead of one long list.
  const tabs: { id: MenuTab; label: string; rows: { href: string; icon: typeof Bell; label: string }[] }[] = [
    {
      id: "learn",
      label: M.tabLearn,
      rows: [
        { href: `${base}/exams/practice`, icon: Shuffle, label: M.practice },
        { href: `${base}/dashboard/saved?tab=questions`, icon: BookmarkCheck, label: M.savedQ },
        { href: `${base}/dashboard/notes`, icon: NotebookPen, label: M.notes },
        { href: `${base}/dashboard/certificates`, icon: Award, label: M.certificates },
        { href: `${base}/institutions`, icon: Building2, label: M.institutions },
      ],
    },
    {
      id: "account",
      label: M.tabAccount,
      rows: [
        { href: profileHref(locale, user), icon: IdCard, label: M.publicProfile },
        { href: `${base}/account`, icon: UserRound, label: M.profile },
        { href: `${base}/account#security`, icon: ShieldCheck, label: M.security },
        { href: `${base}/messages`, icon: MessageCircle, label: M.messages },
        { href: `${base}/dashboard/notifications`, icon: Bell, label: M.notifications },
      ],
    },
    {
      id: "more",
      label: M.tabMore,
      rows: [
        { href: `${base}/dashboard/studio/writing`, icon: PenLine, label: M.writing },
        { href: `${base}/help`, icon: LifeBuoy, label: M.help },
        { href: `${base}/contact?topic=report`, icon: Flag, label: M.report },
      ],
    },
  ];
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  const close = () => setOpen(false);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        data-tour="account"
        aria-label={user.name}
        className="ml-0.5 grid size-10 place-items-center rounded-full bg-foreground/[0.07] p-0.5 transition hover:bg-foreground/[0.12]"
      >
        <UserAvatar name={user.name} image={user.image} className="size-full rounded-full" />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-menu-in absolute right-0 top-full z-50 mt-4 flex max-h-[calc(100dvh-5.5rem)] lg:mt-3 w-[min(21rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-float"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            {/* Who you are, and one tap to your profile (like Facebook's menu card). */}
            <Link href={profileHref(locale, user)} onClick={close} role="menuitem" className="group flex items-center gap-3 rounded-2xl bg-muted/70 p-3 transition hover:bg-muted">
              <UserAvatar name={user.name} image={user.image} className="size-11 rounded-full text-base" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{user.name}</span>
                <span className="block truncate text-[13px] text-muted-foreground">{M.publicProfile}</span>
              </span>
              <ChevronRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground" />
            </Link>

            <div className="mt-2 grid grid-cols-4 gap-1">
              {tiles.map((it) => (
                <Link
                  key={it.href}
                  href={it.href}
                  role="menuitem"
                  onClick={close}
                  className="group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center text-[11px] font-semibold leading-tight transition hover:bg-muted"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-muted transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <it.icon className="size-[18px]" />
                  </span>
                  {it.label}
                </Link>
              ))}
            </div>

            <Link href={`${base}/account?tab=usage`} role="menuitem" onClick={close} className="mt-1.5 flex items-center gap-3 rounded-2xl px-3 py-2 text-sm transition hover:bg-muted">
              <Coins className="size-[18px] text-muted-foreground" />
              <span className="flex-1 font-medium">{creditText(locale as Locale).title}</span>
              <span className="font-semibold tabular-nums">{credits === null ? "" : formatNumber(credits, locale as Locale)}</span>
            </Link>

            {["teacher", "editor", "admin", "super_admin"].includes(user.role) && (
              <Link
                href={`${base}/dashboard/work`}
                role="menuitem"
                onClick={close}
                className="mt-1.5 flex items-center gap-3 rounded-2xl bg-primary px-3 py-2.5 text-primary-foreground transition hover:opacity-90"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-white/15">
                  <ClipboardCheck className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{M.work}</span>
                  <span className="block truncate text-xs opacity-75">{M.workDesc}</span>
                </span>
                <ArrowUpRight className="size-4 opacity-75" />
              </Link>
            )}

            {!!user.roles?.length && (
              <Link
                href={`${base}/dashboard/studio`}
                role="menuitem"
                onClick={close}
                className="mt-1.5 flex items-center gap-3 rounded-2xl bg-muted/70 px-3 py-2.5 transition hover:bg-muted"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-card ring-1 ring-border">
                  <Sparkles className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{M.studio}</span>
                  <span className="block truncate text-xs text-muted-foreground">{M.studioDesc}</span>
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground" />
              </Link>
            )}

            {user.teacher && (
              <Link
                href={`${base}/admin`}
                role="menuitem"
                onClick={close}
                className="mt-1.5 flex items-center gap-3 rounded-2xl bg-primary px-3 py-2.5 text-primary-foreground transition hover:opacity-90"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/app-icon.webp" alt="" width={32} height={32} loading="lazy" decoding="async" className="size-8 rounded-lg bg-white" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{M.admin}</span>
                  <span className="block truncate text-xs opacity-75">{M.adminDesc}</span>
                </span>
                <ArrowUpRight className="size-4 opacity-75" />
              </Link>
            )}

            <div className="mt-2 border-t border-border pt-2">
              <div role="tablist" aria-label={labels.myAccount} className="grid grid-cols-3 gap-1 rounded-2xl bg-muted/70 p-1">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={t.id === current.id}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "rounded-xl px-2 py-1.5 text-xs font-semibold transition",
                      t.id === current.id ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div role="tabpanel" className="mt-1 flex flex-col">
                {current.rows.map((it) => (
                  <Link key={it.href} href={it.href} role="menuitem" onClick={close} className="group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition hover:bg-muted">
                    <it.icon className="size-[18px] text-muted-foreground transition group-hover:text-foreground" />
                    <span className="flex-1 font-medium">{it.label}</span>
                    <ChevronRight className="size-4 text-muted-foreground/40" />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Log out on the left; language and theme as two icon buttons on the right (as in the footer), always in view. */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border p-2">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setConfirm(true);
              }}
              className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-danger transition hover:bg-danger-soft"
            >
              <LogOut className="size-[18px]" /> {labels.logout}
            </button>
            <div className="flex items-center gap-2">
              <LangSwitch locale={locale} label={labels.language} up end buttonClassName={toggleBtn} />
              <ThemeMenu labels={labels.theme} up end buttonClassName={toggleBtn} />
            </div>
          </div>
        </div>
      )}

      <LogoutDialog open={confirm} onClose={() => setConfirm(false)} home={base} labels={labels} />
    </div>
  );
}

/** "Log out?" — a centred card with an icon tile, Cancel and a solid Log out button. */
export function LogoutDialog({
  open,
  onClose,
  home,
  labels,
}: {
  open: boolean;
  onClose: () => void;
  home: string;
  labels: Pick<UserMenuLabels, "logout" | "logoutTitle" | "logoutText" | "cancel" | "close">;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Overlay open={open} onClose={onClose} side="center" closeLabel={labels.close} z={95}>
      <div className="p-6 sm:p-7">
        <span className="grid size-14 place-items-center rounded-2xl bg-muted">
          <LogOut className="size-6" />
        </span>
        <h2 className="mt-5 text-xl font-bold">{labels.logoutTitle}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{labels.logoutText}</p>
        <div className="mt-7 flex justify-end gap-2.5">
          <button type="button" onClick={onClose} className="rounded-2xl border border-border px-5 py-3 text-sm font-semibold transition hover:bg-muted">
            {labels.cancel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              // This device stops getting the account's pushes, and its local data goes with it.
              await disablePush().catch(() => {});
              forgetAccountStorage();
              await authClient.signOut().catch(() => null);
              await clearOffline();
              window.location.replace(home);
            }}
            className={cn("rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90", busy && "opacity-60")}
          >
            {busy ? "…" : labels.logout}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

"use client";

import { ArrowUpRight, Award, Bell, Bookmark, BookmarkCheck, Building2, ChartNoAxesColumn, ChevronRight, Flag, GraduationCap, LayoutDashboard, LifeBuoy, LogOut, IdCard, MessageCircle, NotebookPen, PenLine, ShieldCheck, Shuffle, UserRound, Sparkles, ClipboardCheck } from "lucide-react";
import Link from "@/components/ui/link";
import { useEffect, useRef, useState } from "react";

import type { Me } from "@/components/account/account-provider";
import { ThemeSegmented, type ThemeLabels } from "@/components/theme/theme";
import { Overlay } from "@/components/ui/sheet";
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
export function UserMenu({ user, locale, labels, placement = "header", active = false }: { user: Me; locale: string; labels: UserMenuLabels; placement?: "header" | "tab"; active?: boolean }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [tab, setTab] = useState<MenuTab>("learn");
  const ref = useRef<HTMLDivElement>(null);
  const base = `/${locale}`;
  const role = user.actualRole ?? user.role;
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
        { href: `${base}/write`, icon: PenLine, label: M.writing },
        { href: `${base}/help`, icon: LifeBuoy, label: M.help },
        { href: `${base}/contact?topic=report`, icon: Flag, label: M.report },
      ],
    },
  ];
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  const close = () => setOpen(false);

  return (
    <div className={placement === "tab" ? "relative flex" : "relative"} ref={ref}>
      {placement === "tab" ? (
        // Phones: the last tab of the bottom bar is the account (like Facebook's menu tab).
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="menu"
          data-tour="account"
          aria-label={user.name}
          title={user.name}
          className="relative flex flex-1 items-center justify-center"
        >
          {(open || active) && <span aria-hidden className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-foreground" />}
          <span className={cn("grid size-9 place-items-center rounded-full ring-2 transition", open || active ? "ring-foreground" : "ring-transparent")}>
            <UserAvatar name={user.name} image={user.image} className="size-[30px] rounded-full text-xs" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="menu"
          data-tour="account"
          aria-label={user.name}
          className="ml-0.5 grid size-10 place-items-center rounded-xl border border-border bg-card p-0.5 transition"
        >
          <UserAvatar name={user.name} image={user.image} className="size-full rounded-[7px]" />
        </button>
      )}

      {open && (
        <div
          role="menu"
          className={cn(
            "animate-menu-in z-50 flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-float",
            placement === "tab"
              ? "fixed inset-x-2 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] max-h-[calc(100dvh-9rem)]"
              : "absolute right-0 top-full mt-2 max-h-[calc(100dvh-5.5rem)] w-[min(21rem,calc(100vw-1.5rem))]",
          )}
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            <div className="relative overflow-hidden rounded-2xl bg-muted/70 p-3.5">
              <div aria-hidden className="orbit -right-10 -top-12 size-32" />
              <div className="relative flex items-center gap-3">
                <UserAvatar name={user.name} image={user.image} className="size-12 rounded-2xl text-lg" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{user.name}</p>
                  {user.email && <p className="truncate text-sm text-muted-foreground">{user.email}</p>}
                </div>
              </div>
              <div className="relative mt-3 flex items-center justify-between gap-2">
                {/* Staff level (when there is one) and every member role, side by side. */}
                <span className="flex min-w-0 flex-wrap gap-1">
                  {(role !== "student" || !user.roles?.length) && (
                    <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{labels.roles[role] ?? role}</span>
                  )}
                  {(user.roles ?? [])
                    .filter((r) => !(r === "teacher" && role === "teacher"))
                    .map((r) => (
                      <span key={r} className="rounded-full bg-card px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-foreground ring-1 ring-border">
                        {M.memberRoles[r] ?? r}
                      </span>
                    ))}
                </span>
                <Link href={`${base}/account`} onClick={close} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
                  {labels.myAccount} <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </div>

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
                {current.id === "more" && (
                  <div className="mt-2">
                    <ThemeSegmented labels={labels.theme} />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="shrink-0 border-t border-border p-2">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setConfirm(true);
              }}
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-semibold text-danger transition hover:bg-danger-soft"
            >
              <LogOut className="size-[18px]" /> {labels.logout}
            </button>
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

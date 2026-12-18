"use client";

import { site as siteConfig } from "@/config/site";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesColumn,
  Gauge,
  Keyboard,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Settings,
  UserRound,
  type LucideIcon, Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { NotificationBell } from "@/components/community/notification-bell";
import { LogoutDialog } from "@/components/layout/user-menu";
import { MessagesButton } from "@/components/messages/messages-button";
import type { Locale } from "@/lib/i18n/config";
import { ThemeSegmented } from "@/components/theme/theme";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";

import type { AdminAccess } from "./admin-sections";

type Row = { href: string; label: string; icon: LucideIcon; external?: boolean };

const ROLE: Record<string, string> = { teacher: "Teacher", editor: "Editor", admin: "Admin", super_admin: "Super admin" };

/**
 * The admin's own account menu (not the student one): who you are and your role, the staff
 * workspace pages for that role, a way out to the public site and your own pages, theme, log out.
 */
export function AdminUserMenu({
  user,
  lang,
  access,
}: {
  user: { name: string; email: string; image: string | null; role: string };
  lang: string;
  access: AdminAccess;
}) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const [last, setLast] = useState(pathname);
  if (last !== pathname) {
    setLast(pathname);
    setOpen(false);
  }
  // Absolute: on the admin's own address a relative "/bn" would stay on that host.
  const site = `${siteConfig.url}/${lang}`;
  const base = `${site}/admin`;

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const workspace: Row[] = [
    { href: base, label: "Admin dashboard", icon: Gauge },
    ...(access.owner ? [{ href: `${base}/activity`, label: "Activity log", icon: Activity }] : []),
    ...(access.owner ? [{ href: `${base}/settings`, label: "Site settings", icon: Settings }] : []),
    ...(access.owner ? [{ href: `${base}/usage`, label: "Usage & billing", icon: ChartNoAxesColumn }] : []),
    // Your own work (exams you made, posts, tutoring) lives in Studio on the main site.
    { href: `${site}/dashboard/studio`, label: "My Studio", icon: Sparkles },
    { href: `${site}/docs`, label: "Staff handbook", icon: BookOpen },
  ];
  const personal: Row[] = [
    { href: site, label: "View the site", icon: ArrowUpRight, external: true },
    { href: `${site}/dashboard`, label: "My dashboard", icon: LayoutDashboard },
    { href: `${site}/account`, label: "Profile & security", icon: UserRound },
    { href: `${site}/messages`, label: "Messages", icon: MessageCircle },
  ];
  const close = () => setOpen(false);

  const section = (title: string, rows: Row[]) => (
    <div className="pt-1.5">
      <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      {rows.map((r) => (
        <Link key={r.href} href={r.href} role="menuitem" onClick={close} className="group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition hover:bg-muted">
          <r.icon className="size-4 text-muted-foreground transition group-hover:text-foreground" />
          <span className="flex-1">{r.label}</span>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account: ${user.name}`}
        className="ml-0.5 grid size-10 place-items-center rounded-xl border border-border bg-card p-0.5 transition"
      >
        <UserAvatar name={user.name} image={user.image} className="size-full rounded-[7px]" />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-menu-in absolute right-0 top-full z-50 mt-2 flex max-h-[calc(100dvh-5.5rem)] w-[min(19rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-float"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            <div className="flex items-center gap-3 rounded-2xl bg-muted/70 p-3">
              <UserAvatar name={user.name} image={user.image} className="size-11 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
              <span className="shrink-0 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">{ROLE[user.role] ?? user.role}</span>
            </div>
            {section("Workspace", workspace)}
            <div className="mt-1 border-t border-border">{section("You", personal)}</div>
            <div className="mt-1 border-t border-border pt-3">
              <ThemeSegmented labels={{ theme: "Theme", light: "Light", dark: "Dark", system: "System" }} />
              <p className="mt-3 flex items-center gap-2 px-3 text-xs text-muted-foreground">
                <Keyboard className="size-3.5" /> <kbd className="rounded border border-border px-1 font-sans">Ctrl K</kbd> jumps to any admin page
              </p>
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
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-danger transition hover:bg-danger-soft"
            >
              <LogOut className="size-4" /> Log out
            </button>
          </div>
        </div>
      )}

      <LogoutDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        home={site}
        labels={{ logout: "Log out", logoutTitle: "Log out of Nirdeshona?", logoutText: "You'll need your password and the staff sign-in code to come back to the admin.", cancel: "Cancel", close: "Close" }}
      />
    </div>
  );
}

/** Right side of the admin header: messages, notifications (live counts from /api/me) and the admin menu. */
export function AdminAccount({
  user,
  lang,
  access,
  labels,
}: {
  user: { name: string; email: string; image: string | null; role: string };
  lang: Locale;
  access: AdminAccess;
  labels: { messages: string; notifications: { title: string; empty: string; markAll: string; viewAll?: string } };
}) {
  const { user: me } = useAccount();
  return (
    <>
      {me && <MessagesButton locale={lang} label={labels.messages} />}
      {me && <NotificationBell key={me.id} locale={lang} unread={me.unread} labels={labels.notifications} />}
      <AdminUserMenu user={{ ...user, image: me?.image ?? user.image }} lang={lang} access={access} />
    </>
  );
}

"use client";

import { ArrowUpRight, LayoutDashboard, LifeBuoy, LogOut, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { Me } from "@/components/account/account-provider";
import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import { authClient } from "@/lib/auth/client";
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
};

/** Avatar button → account card (web.nirdeshona.com style) with a confirm-before-logout dialog. */
export function UserMenu({ user, locale, labels }: { user: Me; locale: string; labels: UserMenuLabels }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const base = `/${locale}`;
  const role = user.actualRole ?? user.role;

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

  const items = [
    { href: `${base}/dashboard`, icon: LayoutDashboard, label: labels.dashboard, desc: labels.dashboardDesc },
    { href: `${base}/account`, icon: UserRound, label: labels.profile, desc: labels.profileDesc },
    ...(user.teacher ? [{ href: `${base}/admin`, icon: ShieldCheck, label: labels.admin, desc: labels.adminDesc }] : []),
    { href: `${base}/contact`, icon: LifeBuoy, label: labels.support, desc: labels.supportDesc },
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={user.name}
        className="ml-0.5 grid size-10 place-items-center rounded-xl border border-border bg-card p-0.5 transition hover:border-foreground/30"
      >
        <UserAvatar name={user.name} image={user.image} className="size-full rounded-[10px]" />
      </button>

      {open && (
        <div role="menu" className="animate-menu-in absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-3xl border border-border bg-card p-2 shadow-float">
          <div className="rounded-2xl bg-muted/70 p-3.5">
            <div className="flex items-center gap-3">
              <UserAvatar name={user.name} image={user.image} className="size-12 rounded-2xl text-lg" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.name}</p>
                {user.email && <p className="truncate text-sm text-muted-foreground">{user.email}</p>}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {labels.roles[role] ?? role}
              </span>
              <Link href={`${base}/account`} onClick={() => setOpen(false)} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
                {labels.myAccount} <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-1.5 flex flex-col">
            {items.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="group flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition hover:bg-muted"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <it.icon className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{it.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{it.desc}</span>
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground/50 transition group-hover:text-foreground" />
              </Link>
            ))}
          </div>

          <div className="mt-1 border-t border-border pt-1.5">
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
              await authClient.signOut().catch(() => null);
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

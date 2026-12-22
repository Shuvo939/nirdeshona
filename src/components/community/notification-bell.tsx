"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { Bell, CheckCheck, ClipboardCheck, Info, Mail, MessageSquare } from "lucide-react";
import Link from "@/components/ui/link";
import { useEffect, useRef, useState } from "react";

import { readAllNotifications, updateNotification } from "@/app/actions/community";
import { useLiveEvent } from "@/components/live/live-provider";
import { timeAgo, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Item = { id: string; kind: string; title: string; body: string | null; href: string | null; read: boolean; createdAt: string };
const icons: Record<string, typeof Bell> = { comment_reply: MessageSquare, result_ready: ClipboardCheck, message: Mail };

export function NotificationBell({ locale, unread, labels }: { locale: Locale; unread: number; labels: { title: string; empty: string; markAll: string; viewAll?: string } }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const [count, setCount] = useState(unread);
  const [now, setNow] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  // New notifications arrive live; an open list goes stale, so it reloads next time.
  useLiveEvent((e) => {
    if (e.t !== "unread") return;
    setCount((c) => (typeof e.n === "number" ? e.n : Math.max(0, c + Number(e.d || 0))));
    if (Number(e.d) > 0) setItems(null);
  });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (!next) return;
    setNow(Date.now());
    const res = await fetch("/api/notifications").catch(() => null);
    if (res?.ok) setItems(((await res.json()) as { items: Item[] }).items);
    else setItems([]);
  };

  /** Opening a notification counts as reading it (the server event also updates other open tabs). */
  const openOne = (n: Item) => {
    setOpen(false);
    if (n.read) return;
    setCount((c) => Math.max(0, c - 1));
    setItems((v) => v?.map((i) => (i.id === n.id ? { ...i, read: true } : i)) ?? v);
    void updateNotification("read", n.id).catch(() => {});
  };

  const markAll = async () => {
    setCount(0);
    setItems((v) => v?.map((i) => ({ ...i, read: true })) ?? v);
    await readAllNotifications();
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        data-tour="bell"
        aria-label={labels.title}
        aria-expanded={open}
        className={cn(HEADER_BTN, open && "bg-foreground/[0.14]")}
      >
        <Bell className={HEADER_ICON} />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 ring-2 ring-background grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[0.62rem] font-bold leading-4 text-white">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>
      {open && (
        <div className="animate-menu-in fixed inset-x-3 top-16 z-50 overflow-hidden rounded-3xl border border-border bg-card shadow-float sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="font-semibold">{labels.title}</p>
            {count > 0 && (
              <button type="button" onClick={markAll} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                <CheckCheck className="size-4" /> {labels.markAll}
              </button>
            )}
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {items === null ? (
              <div className="flex flex-col gap-3 p-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-12 animate-pulse rounded-2xl bg-muted" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">{labels.empty}</p>
            ) : (
              <ul className="divide-y divide-border">
                {items.map((n) => {
                  const I = icons[n.kind] ?? Info;
                  const inner = (
                    <>
                      <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl", n.read ? "bg-muted text-muted-foreground" : "bg-secondary text-primary")}>
                        <I className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm leading-snug", !n.read && "font-semibold")}>{n.title}</span>
                        {n.body && <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.body}</span>}
                        <span className="mt-1 block text-xs text-muted-foreground">{timeAgo(n.createdAt, locale, now)}</span>
                      </span>
                      {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" />}
                    </>
                  );
                  return (
                    <li key={n.id}>
                      {n.href ? (
                        <Link href={`/${locale}${n.href}`} onClick={() => openOne(n)} className="flex gap-3 px-4 py-3 hover:bg-muted">
                          {inner}
                        </Link>
                      ) : (
                        <button type="button" onClick={() => openOne(n)} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-muted">
                          {inner}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {labels.viewAll && (
            <Link href={`/${locale}/dashboard/notifications`} onClick={() => setOpen(false)} className="block border-t border-border px-4 py-3 text-center text-sm font-semibold hover:bg-muted">
              {labels.viewAll} →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

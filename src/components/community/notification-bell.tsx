"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { Bell, CheckCheck, ClipboardCheck, Info, Mail, MessageSquare, Settings, Trash2, X } from "lucide-react";
import Link from "@/components/ui/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { deleteNotifications, readAllNotifications, updateNotification } from "@/app/actions/community";
import { useLiveEvent } from "@/components/live/live-provider";
import { timeAgo, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Item = { id: string; kind: string; title: string; body: string | null; href: string | null; read: boolean; createdAt: string };
const icons: Record<string, typeof Bell> = { comment_reply: MessageSquare, result_ready: ClipboardCheck, message: Mail };

type BellLabels = { title: string; empty: string; markAll: string; viewAll?: string; all?: string; unreadTab?: string; newer?: string; earlier?: string; settings?: string; remove?: string; markRead?: string; close?: string; noUnread?: string };

export function NotificationBell({ locale, unread, labels }: { locale: Locale; unread: number; labels: BellLabels }) {
  const [only, setOnly] = useState(false);
  const [phone, setPhone] = useState(false);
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
    // Phones: a full screen (like search), so the page underneath doesn't scroll.
    const phone = window.matchMedia("(max-width: 639px)").matches;
    if (phone) document.documentElement.style.overflow = "hidden";
    const onDown = (e: MouseEvent) => !phone && !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Phones: the panel goes to <body> so the header's blur can't trap the full screen inside the header.
  const portal = (node: React.ReactNode) => (phone && typeof document !== "undefined" ? createPortal(node, document.body) : node);

  const remove = (n: Item) => {
    if (!n.read) setCount((c) => Math.max(0, c - 1));
    setItems((v) => v?.filter((i) => i.id !== n.id) ?? v);
    void deleteNotifications([n.id]).catch(() => {});
  };
  const markOne = (n: Item) => {
    if (n.read) return;
    setCount((c) => Math.max(0, c - 1));
    setItems((v) => v?.map((i) => (i.id === n.id ? { ...i, read: true } : i)) ?? v);
    void updateNotification("read", n.id).catch(() => {});
  };

  const toggle = async () => {
    const next = !open;
    setPhone(window.matchMedia("(max-width: 639px)").matches);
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
      {open && portal(
        <div
          role="dialog"
          aria-label={labels.title}
          className="animate-menu-in fixed inset-0 z-[80] flex flex-col bg-card sm:absolute sm:inset-auto sm:right-0 sm:top-12 sm:max-h-[min(36rem,calc(100dvh-5rem))] sm:w-[26rem] sm:rounded-3xl sm:border sm:border-border sm:shadow-float"
        >
          {/* Title, mark all read, settings, close (phones). */}
          <div className="flex shrink-0 items-center gap-1 px-4 pb-2 pt-3">
            <p className="flex-1 text-xl font-bold">{labels.title}</p>
            {count > 0 && (
              <button type="button" onClick={markAll} aria-label={labels.markAll} title={labels.markAll} className="grid size-9 place-items-center rounded-full hover:bg-muted">
                <CheckCheck className="size-[18px]" />
              </button>
            )}
            {labels.settings && (
              <Link href={`/${locale}/dashboard/notifications/settings`} onClick={() => setOpen(false)} aria-label={labels.settings} title={labels.settings} className="grid size-9 place-items-center rounded-full hover:bg-muted">
                <Settings className="size-[18px]" />
              </Link>
            )}
            <button type="button" onClick={() => setOpen(false)} aria-label={labels.close ?? "×"} className="grid size-9 place-items-center rounded-full hover:bg-muted sm:hidden">
              <X className="size-5" />
            </button>
          </div>
          {/* All / Unread, like Facebook. */}
          <div className="flex shrink-0 gap-2 px-4 pb-2">
            {[
              [false, labels.all ?? labels.title],
              [true, labels.unreadTab ?? labels.markAll],
            ].map(([v, l]) => (
              <button
                key={String(v)}
                type="button"
                onClick={() => setOnly(v as boolean)}
                aria-pressed={only === v}
                className={cn("h-8 rounded-full px-3.5 text-sm font-semibold transition", only === v ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10")}
              >
                {l as string}
                {v === true && count > 0 && <span className="ml-1.5 tabular-nums">{count > 99 ? "99+" : count}</span>}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2">
            {items === null ? (
              <div className="flex flex-col gap-3 p-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="size-12 animate-pulse rounded-full bg-muted" />
                    <div className="h-10 flex-1 animate-pulse rounded-xl bg-muted" />
                  </div>
                ))}
              </div>
            ) : (
              (() => {
                const shown = items.filter((i) => !only || !i.read);
                if (!shown.length) return <p className="px-4 py-12 text-center text-sm text-muted-foreground">{only ? (labels.noUnread ?? labels.empty) : labels.empty}</p>;
                const dayAgo = now - 86_400_000;
                const groups: [string | undefined, Item[]][] = [
                  [labels.newer, shown.filter((i) => Date.parse(i.createdAt) >= dayAgo)],
                  [labels.earlier, shown.filter((i) => Date.parse(i.createdAt) < dayAgo)],
                ];
                return groups
                  .filter(([, g]) => g.length)
                  .map(([title, g]) => (
                    <section key={title ?? "x"}>
                      {title && <h3 className="px-4 pb-1 pt-2 text-[15px] font-bold">{title}</h3>}
                      <ul className="px-2">
                        {g.map((n) => {
                          const I = icons[n.kind] ?? Info;
                          const inner = (
                            <>
                              <span className={cn("relative mt-0.5 grid size-12 shrink-0 place-items-center rounded-full", n.read ? "bg-muted text-muted-foreground" : "bg-foreground/[0.08] text-foreground")}>
                                <I className="size-5" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className={cn("block text-[14px] leading-snug", !n.read ? "font-semibold" : "text-foreground/80")}>{n.title}</span>
                                {n.body && <span className="mt-0.5 line-clamp-2 block text-[13px] text-muted-foreground">{n.body}</span>}
                                <span className={cn("mt-1 block text-xs", n.read ? "text-muted-foreground" : "font-semibold text-foreground")}>{timeAgo(n.createdAt, locale, now)}</span>
                              </span>
                            </>
                          );
                          return (
                            <li key={n.id} className="group relative flex items-start gap-1 rounded-xl hover:bg-muted/70">
                              {n.href ? (
                                <Link href={`/${locale}${n.href}`} onClick={() => openOne(n)} className="flex min-w-0 flex-1 gap-3 px-2 py-2.5">
                                  {inner}
                                </Link>
                              ) : (
                                <button type="button" onClick={() => openOne(n)} className="flex min-w-0 flex-1 gap-3 px-2 py-2.5 text-left">
                                  {inner}
                                </button>
                              )}
                              {/* Quick actions: mark read, remove (to Trash). */}
                              <span className="flex shrink-0 flex-col items-center gap-1 py-2.5 pr-1">
                                {!n.read ? (
                                  <button type="button" onClick={() => markOne(n)} aria-label={labels.markRead ?? labels.markAll} title={labels.markRead ?? labels.markAll} className="grid size-8 place-items-center rounded-full hover:bg-foreground/10">
                                    <span className="size-2.5 rounded-full bg-primary" />
                                  </button>
                                ) : (
                                  <span className="size-8" />
                                )}
                                {labels.remove && (
                                  <button type="button" onClick={() => remove(n)} aria-label={labels.remove} title={labels.remove} className="grid size-8 place-items-center rounded-full text-muted-foreground opacity-100 hover:bg-foreground/10 hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100">
                                    <Trash2 className="size-4" />
                                  </button>
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ));
              })()
            )}
          </div>
          {labels.viewAll && (
            <Link href={`/${locale}/dashboard/notifications`} onClick={() => setOpen(false)} className="block shrink-0 border-t border-border px-4 py-3 text-center text-sm font-semibold hover:bg-muted">
              {labels.viewAll} →
            </Link>
          )}
        </div>,
      )}
    </div>
  );
}

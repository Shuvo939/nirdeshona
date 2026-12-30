"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { Bell, CheckCheck, ClipboardCheck, Info, Mail, MessageSquare, Settings, Trash2, X } from "@/components/icons";
import Link from "@/components/ui/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { deleteNotifications, readAllNotifications, updateNotification } from "@/app/actions/community";
import { useLiveEvent } from "@/components/live/live-provider";
import { lockScroll } from "@/lib/browser/scroll-lock";
import { formatNumber, timeAgo, type Locale } from "@/lib/i18n/config";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { SelectBox, useConfirm } from "@/components/ui/confirm";
import { cn } from "@/lib/utils";

type Item = { id: string; kind: string; title: string; body: string | null; href: string | null; read: boolean; createdAt: string };
/** The long-press timer (one bell is open at a time; only the pointer handlers touch it). */
const hold: { timer: ReturnType<typeof setTimeout> | null; long: boolean } = { timer: null, long: false };

function startHold(onLong: () => void) {
  hold.long = false;
  hold.timer = setTimeout(() => {
    hold.long = true;
    onLong();
  }, 450);
}
function endHold() {
  if (hold.timer) clearTimeout(hold.timer);
}
/** After a long press the following click only ends it (true once). */
function takeLong() {
  const was = hold.long;
  hold.long = false;
  return was;
}

const icons: Record<string, typeof Bell> = { comment_reply: MessageSquare, result_ready: ClipboardCheck, message: Mail };

type BellLabels = { markAllText?: string; title: string; empty: string; markAll: string; viewAll?: string; all?: string; unreadTab?: string; newer?: string; earlier?: string; settings?: string; remove?: string; markRead?: string; close?: string; noUnread?: string };

export function NotificationBell({ locale, unread, labels }: { locale: Locale; unread: number; labels: BellLabels }) {
  const [only, setOnly] = useState(false);
  const [phone, setPhone] = useState(false);
  // Select mode (a long press on an item or its bin): tick one or several, then act. No "delete all".
  const [sel, setSel] = useState<Set<string> | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const D = DELETE_UI[locale];

  const holdStart = (id: string) =>
    startHold(() => {
      setSel(new Set([id]));
      navigator.vibrate?.(20);
    });
  const holdEnd = endHold;
  const toggleSel = (id: string) =>
    setSel((s0) => {
      const n = new Set(s0 ?? []);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n.size ? n : null;
    });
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
    const free = phone ? lockScroll() : undefined;
    const onDown = (e: MouseEvent) => !phone && !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      free?.();
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Phones: the panel goes to <body> so the header's blur can't trap the full screen inside the header.
  const portal = (node: React.ReactNode) => (phone && typeof document !== "undefined" ? createPortal(node, document.body) : node);

  const removeIds = async (ids: string[]) => {
    if (!ids.length || !(await confirm({ title: ids.length > 1 ? D.deleteSelected : (labels.remove ?? D.delete), count: ids.length }))) return;
    const gone = new Set(ids);
    setCount((c) => Math.max(0, c - (items ?? []).filter((i) => gone.has(i.id) && !i.read).length));
    setItems((v) => v?.filter((i) => !gone.has(i.id)) ?? v);
    setSel(null);
    void deleteNotifications(ids).catch(() => {});
  };
  const readIds = (ids: string[]) => {
    const unreadIds = (items ?? []).filter((i) => ids.includes(i.id) && !i.read).map((i) => i.id);
    setCount((c) => Math.max(0, c - unreadIds.length));
    setItems((v) => v?.map((i) => (ids.includes(i.id) ? { ...i, read: true } : i)) ?? v);
    setSel(null);
    for (const id of unreadIds) void updateNotification("read", id).catch(() => {});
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
    if (!(await confirm({ title: labels.markAll, text: labels.markAllText ?? "", confirmLabel: labels.markAll, icon: <CheckCheck className="size-5" /> }))) return;
    setCount(0);
    setItems((v) => v?.map((i) => ({ ...i, read: true })) ?? v);
    await readAllNotifications();
  };

  const shown = (items ?? []).filter((i) => !only || !i.read);
  const dayAgo = now - 86_400_000;
  const groups: [string | undefined, Item[]][] = [
    [labels.newer, shown.filter((i) => Date.parse(i.createdAt) >= dayAgo)],
    [labels.earlier, shown.filter((i) => Date.parse(i.createdAt) < dayAgo)],
  ];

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
            {count > 9 ? `${formatNumber(9, locale)}+` : formatNumber(count, locale)}
          </span>
        )}
      </button>
      {open && portal(
        <div
          role="dialog"
          aria-label={labels.title}
          className="animate-menu-in fixed inset-0 z-[80] flex flex-col bg-card sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-4 lg:mt-3 sm:max-h-[min(36rem,calc(100dvh-5rem))] sm:w-[26rem] sm:rounded-3xl sm:border sm:border-border sm:shadow-float"
        >
          {sel ? (
            // Select mode: how many, mark read, move to Trash, done.
            <div className="flex shrink-0 items-center gap-1 px-3 pb-2 pt-3">
              <button type="button" onClick={() => setSel(null)} aria-label={D.cancel} className="grid size-9 place-items-center rounded-full hover:bg-muted">
                <X className="size-5" />
              </button>
              <p className="flex-1 font-bold">{D.selected(formatNumber(sel.size, locale))}</p>
              <button type="button" onClick={() => readIds([...sel])} aria-label={labels.markRead} title={labels.markRead} className="grid size-9 place-items-center rounded-full hover:bg-muted">
                <CheckCheck className="size-[18px]" />
              </button>
              <button type="button" onClick={() => void removeIds([...sel])} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-danger-soft px-3.5 text-sm font-semibold text-danger">
                <Trash2 className="size-4" /> {D.deleteSelected}
              </button>
            </div>
          ) : (
          <div className="flex shrink-0 items-center gap-1 px-4 pb-2 pt-3">
            <p className="flex-1 text-xl font-bold">{labels.title}</p>
            {count > 0 && (
              <button type="button" onClick={markAll} aria-label={labels.markAll} title={labels.markAll} className="grid size-9 place-items-center rounded-full hover:bg-muted">
                <CheckCheck className="size-[18px]" />
              </button>
            )}
            {labels.settings && (
              <Link href={`/${locale}/account?tab=alerts`} onClick={() => setOpen(false)} aria-label={labels.settings} title={labels.settings} className="grid size-9 place-items-center rounded-full hover:bg-muted">
                <Settings className="size-[18px]" />
              </Link>
            )}
            <button type="button" onClick={() => setOpen(false)} aria-label={labels.close ?? "×"} className="grid size-9 place-items-center rounded-full hover:bg-muted sm:hidden">
              <X className="size-5" />
            </button>
          </div>
          )}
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
                {v === true && count > 0 && <span className="ml-1.5 tabular-nums">{count > 99 ? `${formatNumber(99, locale)}+` : formatNumber(count, locale)}</span>}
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
              !shown.length ? (
                <p className="px-4 py-12 text-center text-sm text-muted-foreground">{only ? (labels.noUnread ?? labels.empty) : labels.empty}</p>
              ) : (
                groups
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
                                {n.body && <span className="mt-0.5 line-clamp-2 text-[13px] text-muted-foreground">{n.body}</span>}
                                <span className={cn("mt-1 block text-xs", n.read ? "text-muted-foreground" : "font-semibold text-foreground")}>{timeAgo(n.createdAt, locale, now)}</span>
                              </span>
                            </>
                          );
                          return (
                            <li
                              key={n.id}
                              className={cn("group relative flex items-start gap-1 rounded-xl hover:bg-muted/70", sel?.has(n.id) && "bg-foreground/[0.06]")}
                              onPointerDown={() => holdStart(n.id)}
                              onPointerUp={() => holdEnd()}
                              onPointerLeave={() => holdEnd()}
                              onPointerCancel={() => holdEnd()}
                              onContextMenu={(e) => e.preventDefault()}
                              onClickCapture={(e) => {
                                // In select mode (or right after a long press) a tap ticks the row instead of opening it.
                                const long = takeLong();
                                if (sel || long) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (!long) toggleSel(n.id);
                                }
                              }}
                            >
                              {sel && (
                                <span className="py-3.5 pl-1">
                                  <SelectBox checked={sel.has(n.id)} onChange={() => toggleSel(n.id)} label={n.title} />
                                </span>
                              )}
                              {n.href ? (
                                <Link href={`/${locale}${n.href}`} onClick={() => openOne(n)} className="flex min-w-0 flex-1 gap-3 px-2 py-2.5">
                                  {inner}
                                </Link>
                              ) : (
                                <button type="button" onClick={() => openOne(n)} className="flex min-w-0 flex-1 gap-3 px-2 py-2.5 text-left">
                                  {inner}
                                </button>
                              )}
                              {/* Quick actions: mark read, remove (to Trash; hold it to start selecting). */}
                              {!sel && <span className="flex shrink-0 flex-col items-center gap-1 py-2.5 pr-1">
                                {!n.read ? (
                                  <button type="button" onClick={() => markOne(n)} aria-label={labels.markRead ?? labels.markAll} title={labels.markRead ?? labels.markAll} className="grid size-8 place-items-center rounded-full hover:bg-foreground/10">
                                    <span className="size-2.5 rounded-full bg-primary" />
                                  </button>
                                ) : (
                                  <span className="size-8" />
                                )}
                                {labels.remove && (
                                  <button type="button" onClick={() => void removeIds([n.id])} aria-label={labels.remove} title={labels.remove} className="grid size-8 place-items-center rounded-full text-muted-foreground opacity-100 hover:bg-foreground/10 hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100">
                                    <Trash2 className="size-4" />
                                  </button>
                                )}
                              </span>}
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))
              )
            )}
          </div>
          {labels.viewAll && (
            <Link href={`/${locale}/dashboard/notifications`} onClick={() => setOpen(false)} className="block shrink-0 border-t border-border px-4 py-3 text-center text-sm font-semibold hover:bg-muted">
              {labels.viewAll} →
            </Link>
          )}
        </div>,
      )}
      {dialog}
    </div>
  );
}

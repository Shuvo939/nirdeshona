"use client";

import { Search, Settings } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { useLive, useLiveEvent } from "@/components/live/live-provider";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { openSathi } from "@/components/help/sathi-dock";

import { PushPrompt } from "./push-prompt";
import { shortTime } from "./time";

type L = Dict["messages"];
export type ChatItem = { id: string; otherId: string; name: string; image: string | null; lastBody: string; lastAt: string; mine: boolean; empty: boolean; unread: boolean };

/** Sent from the open thread so the list's preview follows without a reload. */
export const SENT_EVENT = "nd:dm-sent";
export type SentDetail = { c: string; body: string; at: string };

/**
 * The conversation list: search, unread first-glance, live previews and "typing…". On /messages the
 * items are links; in the chat popup `onOpen` opens a conversation in place and `onRefresh` reloads.
 */
export function ChatList({
  initial,
  locale,
  L,
  onOpen,
  activeId,
  onRefresh,
  actions,
  compact = false,
}: {
  initial: ChatItem[];
  locale: Locale;
  L: L;
  onOpen?: (id: string) => void;
  activeId?: string | null;
  onRefresh?: () => void;
  actions?: ReactNode;
  compact?: boolean;
}) {
  const router = useRouter();
  const refresh = onRefresh ?? router.refresh;
  const pathname = usePathname();
  const { connected } = useLive();
  const { user: me } = useAccount();
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [typing, setTyping] = useState<Record<string, boolean>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const showTyping = (c: string, on: boolean) => {
    clearTimeout(timers.current[c]);
    setTyping((t) => ({ ...t, [c]: on }));
    if (on) timers.current[c] = setTimeout(() => setTyping((t) => ({ ...t, [c]: false })), 4000);
  };
  const open = activeId !== undefined ? activeId : (pathname?.match(/\/messages\/([0-9a-f-]{36})/)?.[1] ?? null);

  // A fresh server list (router.refresh) wins.
  useEffect(() => {
    queueMicrotask(() => setItems(initial));
  }, [initial]);

  // Opening a conversation reads it.
  useEffect(() => {
    if (open) queueMicrotask(() => setItems((v) => v.map((i) => (i.id === open ? { ...i, unread: false } : i))));
  }, [open]);

  const bump = (c: string, patch: Partial<ChatItem>) =>
    setItems((v) => {
      const i = v.findIndex((x) => x.id === c);
      if (i < 0) return v;
      const next = { ...v[i], ...patch, empty: false };
      return [next, ...v.slice(0, i), ...v.slice(i + 1)];
    });

  useLiveEvent((e) => {
    if (e.t === "msg") {
      const c = String(e.c);
      const m = e.m as { body: string; at: string };
      if (!items.some((i) => i.id === c)) return refresh();
      bump(c, { lastBody: m.body, lastAt: m.at, mine: false, unread: !(c === open && document.visibilityState === "visible") });
      showTyping(c, false);
    }
    if (e.t === "typing") {
      const c = String(e.c);
      if (items.some((i) => i.id === c && i.otherId === e.from)) showTyping(c, true);
    }
  });

  useEffect(() => {
    const on = (ev: Event) => {
      const d = (ev as CustomEvent<SentDetail>).detail;
      bump(d.c, { lastBody: d.body, lastAt: d.at, mine: true, unread: false });
    };
    window.addEventListener(SENT_EVENT, on);
    return () => window.removeEventListener(SENT_EVENT, on);
  }, []);

  // Without the live socket, refresh the list now and then.
  useEffect(() => {
    if (connected) return;
    const t = setInterval(() => document.visibilityState === "visible" && refresh(), 60_000);
    return () => clearInterval(t);
  }, [connected, refresh]);

  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? items.filter((i) => i.name.toLowerCase().includes(k)) : items;
  }, [items, q]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={cn("flex items-center justify-between gap-1 px-4 pb-2", compact ? "pt-3" : "pt-4")}>
        <h1 className={cn("mr-auto font-bold", compact ? "text-xl" : "text-2xl")}>{L.title}</h1>
        <Link
          href={`/${locale}/messages/settings`}
          aria-label={L.settings}
          title={L.settings}
          className={cn("grid size-10 place-items-center rounded-full transition hover:bg-muted", pathname?.endsWith("/messages/settings") && "bg-muted")}
        >
          <Settings className="size-5" />
        </Link>
        {actions}
      </div>
      <label className="mx-4 mb-2 flex h-10 items-center gap-2 rounded-full bg-muted px-3.5">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} aria-label={L.search} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </label>
      <PushPrompt L={L.push} userId={me?.id ?? null} />
      <ul className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {!q.trim() && (
          <li>
            {/* Sathi is always first: help, study questions or a chat, from wherever the list is. */}
            <button type="button" onClick={() => openSathi()} className="flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-muted">
              <span aria-hidden className="relative grid size-12 shrink-0 place-items-center rounded-full bg-primary text-base font-bold text-primary-foreground">
                {L.sathiName.slice(0, 1)}
                <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-card bg-success" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{L.sathiName}</span>
                <span className="mt-0.5 block truncate text-sm text-muted-foreground">{L.sathiSub}</span>
              </span>
            </button>
          </li>
        )}
        {shown.map((c) => {
          const isTyping = !!typing[c.id];
          const rowClass = cn("flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-muted", open === c.id && "bg-muted");
          const inner = (
            <>
                <UserAvatar name={c.name} image={c.image} className="size-12 text-base" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={cn("truncate text-[15px]", c.unread ? "font-bold" : "font-semibold")}>{c.name}</span>
                    <span className={cn("shrink-0 text-xs", c.unread ? "font-semibold text-foreground" : "text-muted-foreground")}>{shortTime(c.lastAt, locale)}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-2">
                    <span className={cn("min-w-0 flex-1 truncate text-sm", isTyping ? "font-medium text-success" : c.unread ? "font-semibold text-foreground" : "text-muted-foreground")}>
                      {isTyping ? L.typing : c.empty ? L.noMessages : `${c.mine ? `${L.you}: ` : ""}${c.lastBody}`}
                    </span>
                    {c.unread && <span className="size-2.5 shrink-0 rounded-full bg-accent" aria-label="unread" />}
                  </span>
                </span>
            </>
          );
          return (
            <li key={c.id}>
              {onOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    bump(c.id, { unread: false });
                    onOpen(c.id);
                  }}
                  className={rowClass}
                >
                  {inner}
                </button>
              ) : (
                <Link href={`/${locale}/messages/${c.id}`} aria-current={open === c.id ? "page" : undefined} className={rowClass}>
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
        {items.length > 0 && shown.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">{L.noResults}</li>}
        {items.length === 0 && (
          <li className="px-4 py-10 text-center">
            <p className="text-sm leading-relaxed text-muted-foreground">{L.empty}</p>
            <Link href={`/${locale}/tutors`} className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              {L.findTutor}
            </Link>
          </li>
        )}
      </ul>
    </div>
  );
}

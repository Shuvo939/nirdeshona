"use client";

import { ArrowLeft, Ban, CheckCheck, MoreVertical, Search, Settings, Trash2 } from "@/components/icons";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { blockMember, hideDirectConversation, markConversationRead, messageSettingsState } from "@/app/actions/messages";
import { useAccount } from "@/components/account/account-provider";
import { useConfirm } from "@/components/ui/confirm";
import { useLive, useLiveEvent } from "@/components/live/live-provider";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { DishaFace } from "@/components/help/disha-face";
import { openSathi } from "@/components/help/open-sathi";
import { DISHA_EVENT, lastLine } from "@/lib/browser/disha-store";

import { useChat } from "./chat-dock";
import { MessageSettings } from "./message-ui";
import { PushPrompt } from "./push-prompt";
import { shortTime } from "./time";
import { VoiceButton } from "@/components/ui/voice-button";

type L = Dict["messages"];
export type ChatItem = { id: string; otherId: string; name: string; image: string | null; lastBody: string; lastAt: string; mine: boolean; empty: boolean; unread: boolean };

/** Sent from the open thread so the list's preview follows without a reload. */
export const SENT_EVENT = "nd:dm-sent";
export type SentDetail = { c: string; body: string; at: string };

/**
 * The conversation list: search, unread first-glance, live previews and "typing…". On /messages the
 * items are links; in the chat popup `onOpen` opens a conversation in place and `onRefresh` reloads.
 */
function DishaRow({ L, locale, userId, active, onOpen }: { L: L; locale: Locale; userId: string | null; active: boolean; onOpen?: () => void }) {
  const [last, setLast] = useState<ReturnType<typeof lastLine>>(null);
  useEffect(() => {
    const read = () => setLast(userId ? lastLine(userId) : null);
    queueMicrotask(read);
    window.addEventListener(DISHA_EVENT, read);
    return () => window.removeEventListener(DISHA_EVENT, read);
  }, [userId]);
  const cls = cn("flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-muted", active && "bg-muted");
  const inner = (
    <>
      <DishaFace className="size-12" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[15px] font-semibold">{L.sathiName}</span>
          {last && <span className="shrink-0 text-xs text-muted-foreground">{shortTime(new Date(last.at).toISOString(), locale)}</span>}
        </span>
        <span className="mt-0.5 block truncate text-sm text-muted-foreground">{last ? `${last.mine ? `${L.you}: ` : ""}${last.text}` : L.sathiSub}</span>
      </span>
    </>
  );
  return onOpen ? (
    <button type="button" onClick={onOpen} className={cls}>
      {inner}
    </button>
  ) : (
    <Link href={`/${locale}/messages/disha`} aria-current={active ? "page" : undefined} className={cls}>
      {inner}
    </Link>
  );
}

export function ChatList({
  initial,
  locale,
  L,
  onOpen,
  activeId,
  onRefresh,
  settingsAsked = 0,
  actions,
  compact = false,
}: {
  initial: ChatItem[];
  locale: Locale;
  L: L;
  onOpen?: (id: string) => void;
  activeId?: string | null;
  onRefresh?: () => void;
  /** The popup: goes up each time the settings are asked for from outside. */
  settingsAsked?: number;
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
  const [only, setOnly] = useState(false);
  // The popup keeps its settings inside (no page change): who may write, notifications, blocked people.
  const [settings, setSettings] = useState<null | { value: string; blocked: { id: string; name: string }[] } | "loading">(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const loadSettings = () => {
    setSettings("loading");
    void messageSettingsState()
      .then((r) => setSettings(r ?? null))
      .catch(() => setSettings(null));
  };
  const chat = useChat();
  const leaveSettings = useRef<() => void>(() => {});
  const openSettings = () => {
    if (settings === null) leaveSettings.current = chat?.step(() => setSettings(null)) ?? (() => setSettings(null));
    loadSettings();
  };
  const settingsRef = useRef(openSettings);
  useEffect(() => {
    settingsRef.current = openSettings;
  });
  useEffect(() => {
    if (settingsAsked) queueMicrotask(() => settingsRef.current());
  }, [settingsAsked]);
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
    return items.filter((i) => (!k || i.name.toLowerCase().includes(k)) && (!only || i.unread));
  }, [items, q, only]);
  const unreadCount = items.filter((i) => i.unread).length;

  const markRead = (c: ChatItem) => {
    setMenu(null);
    bump(c.id, { unread: false });
    void markConversationRead(c.id).catch(() => {});
  };
  const del = async (c: ChatItem) => {
    setMenu(null);
    if (!(await confirm({ title: L.deleteChatTitle, text: L.deleteChatText, confirmLabel: L.deleteChat }))) return;
    setItems((v) => v.filter((x) => x.id !== c.id));
    void hideDirectConversation(c.id, locale).catch(() => {});
  };
  const block = async (c: ChatItem) => {
    setMenu(null);
    if (!(await confirm({ title: L.blockTitle.replace("{name}", c.name), text: L.blockText, confirmLabel: L.blockChat, icon: <Ban className="size-5" /> }))) return;
    void blockMember(c.otherId, true, locale).catch(() => {});
  };

  if (settings !== null && onOpen)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className={cn("flex items-center gap-1 px-2 pb-2", compact ? "pt-2" : "pt-3")}>
          <button type="button" onClick={() => leaveSettings.current()} aria-label={L.back} className="grid size-10 place-items-center rounded-full hover:bg-muted">
            <ArrowLeft className="size-5" />
          </button>
          <h2 className="mr-auto text-lg font-bold">{L.settingsTitle}</h2>
          {actions}
        </div>
        <div className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {settings === "loading" ? (
            <div className="flex flex-col gap-3 pt-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-2xl bg-muted" />
              ))}
            </div>
          ) : (
            <MessageSettings value={settings.value} blocked={settings.blocked} locale={locale} L={L} onChange={loadSettings} />
          )}
        </div>
      </div>
    );

  // In the floating chat the page behind keeps the only h1.
  const Title = onOpen ? "h2" : "h1";
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={cn("flex items-center justify-between gap-1 px-4 pb-2", compact ? "pt-3" : "pt-4")}>
        <Title className={cn("mr-auto font-bold", compact ? "text-xl" : "text-2xl")}>{L.title}</Title>
        {onOpen ? (
          <button type="button" onClick={openSettings} aria-label={L.settingsTitle} title={L.settingsTitle} className="grid size-10 place-items-center rounded-full transition hover:bg-muted">
            <Settings className="size-5" />
          </button>
        ) : (
          <Link
            href={`/${locale}/messages/settings`}
            aria-label={L.settings}
            title={L.settings}
            className={cn("grid size-10 place-items-center rounded-full transition hover:bg-muted", pathname?.endsWith("/messages/settings") && "bg-muted")}
          >
            <Settings className="size-5" />
          </Link>
        )}
        {actions}
      </div>
      <label className="mx-4 mb-2 flex h-10 items-center gap-2 rounded-full bg-muted px-3.5">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} aria-label={L.search} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
        <VoiceButton onText={setQ} className="size-8" />
      </label>
      {/* All / Unread, like Messenger. */}
      <div className="flex gap-2 px-4 pb-2">
        {[
          [false, L.listAll],
          [true, L.listUnread],
        ].map(([v, l]) => (
          <button
            key={String(v)}
            type="button"
            onClick={() => setOnly(v as boolean)}
            aria-pressed={only === v}
            className={cn("h-8 rounded-full px-3.5 text-sm font-semibold transition", only === v ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10")}
          >
            {l as string}
            {v === true && unreadCount > 0 && <span className="ml-1.5 tabular-nums">{formatNumber(unreadCount, locale)}</span>}
          </button>
        ))}
      </div>
      <PushPrompt L={L.push} userId={me?.id ?? null} />
      <ul className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {!q.trim() && !only && (
          <li>
            {/* Disha is always first: help, study questions or a chat, opened where the other chats open. */}
            <DishaRow L={L} locale={locale} userId={me?.id ?? null} active={!!pathname?.endsWith("/messages/disha")} onOpen={onOpen && (() => openSathi())} />
          </li>
        )}
        {shown.map((c) => {
          const isTyping = !!typing[c.id];
          const rowClass = cn("flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-muted", open === c.id && "bg-muted");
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
            <li key={c.id} className="group relative flex items-center gap-0.5">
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
              {/* ⋯ per chat (Messenger): mark read, delete, block. */}
              <button
                type="button"
                onClick={() => setMenu((m) => (m === c.id ? null : c.id))}
                aria-label={L.chatMenu}
                aria-expanded={menu === c.id}
                className={cn("grid h-10 w-7 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:text-foreground", menu === c.id && "text-foreground")}
              >
                <MoreVertical className="size-5" />
              </button>
              {menu === c.id && (
                <div role="menu" className="animate-menu-in absolute right-2 top-full z-20 -mt-2 w-48 overflow-hidden rounded-2xl border border-border bg-card p-1 shadow-float">
                  {c.unread && (
                    <button type="button" role="menuitem" onClick={() => markRead(c)} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium hover:bg-muted">
                      <CheckCheck className="size-4" /> {L.markReadChat}
                    </button>
                  )}
                  <button type="button" role="menuitem" onClick={() => void del(c)} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium hover:bg-muted">
                    <Trash2 className="size-4" /> {L.deleteChat}
                  </button>
                  <button type="button" role="menuitem" onClick={() => void block(c)} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-danger hover:bg-danger-soft">
                    <Ban className="size-4" /> {L.blockChat}
                  </button>
                </div>
              )}
            </li>
          );
        })}
        {items.length > 0 && shown.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">{only && !q.trim() ? L.noUnreadChats : L.noResults}</li>}
        {items.length === 0 && (
          <li className="px-4 py-10 text-center">
            <p className="text-sm leading-relaxed text-muted-foreground">{L.empty}</p>
            <Link href={`/${locale}/community/groups`} className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              {L.findPeople}
            </Link>
          </li>
        )}
      </ul>
      {dialog}
    </div>
  );
}

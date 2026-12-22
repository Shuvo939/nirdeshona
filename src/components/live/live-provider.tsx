"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";

/*
 * One live connection per tab (cf-worker-entry.mjs → /api/live → the user's UserState object).
 * Carries new messages, "seen" marks, typing and the bell count. The socket hibernates on the
 * server, so an idle tab costs nothing; if it can't connect (local dev, old proxies) pages fall
 * back to slow polling (`connected` is false).
 */

export type LiveEvent = { t: string; [k: string]: unknown };
type Listener = (e: LiveEvent) => void;
type Ctx = { connected: boolean; dm: number; unread: number; send: (e: LiveEvent) => void; on: (fn: Listener) => () => void; setDm: (n: number) => void };

const LiveContext = createContext<Ctx>({ connected: false, dm: 0, unread: 0, send: () => {}, on: () => () => {}, setDm: () => {} });

/** Show a system notification while the tab is in the background (push is skipped when a tab is open). */
async function background(title: string, body: string, url: string, tag: string) {
  if (document.visibilityState === "visible" || typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, tag, data: { url }, icon: "/icon.png" });
    else new Notification(title, { body, tag, icon: "/icon.png" });
  } catch {
    /* not allowed */
  }
}

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const { user, cached } = useAccount();
  const [connected, setConnected] = useState(false);
  const [dm, setDm] = useState(0);
  const [unread, setUnread] = useState(0);
  const listeners = useRef(new Set<Listener>());
  const socket = useRef<WebSocket | null>(null);
  // Not on the browser's kept copy of the account: the socket waits for /api/me (and its ticket).
  const uid = cached ? null : (user?.id ?? null);
  // The first ticket comes with /api/me; read through a ref so an account refresh doesn't reconnect.
  const firstTicket = useRef<string | null>(null);
  useEffect(() => {
    firstTicket.current = user?.live ?? null;
  }, [user]);

  // Start from /api/me's numbers whenever the account (re)loads.
  useEffect(() => {
    if (!user || cached) return;
    queueMicrotask(() => {
      setDm(user.dm ?? 0);
      setUnread(user.unread ?? 0);
    });
  }, [user, cached]);

  useEffect(() => {
    if (!uid || typeof WebSocket === "undefined") return;
    let stopped = false;
    let tries = 0;
    let ticket: string | null = firstTicket.current;
    let ping: ReturnType<typeof setInterval> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const lang = document.documentElement.lang === "en" ? "en" : "bn";

    const connect = async () => {
      if (stopped) return;
      if (!ticket) {
        const res = await fetch("/api/live/ticket", { cache: "no-store" }).catch(() => null);
        if (res?.status === 401) return;
        ticket = res?.ok ? ((await res.json()) as { live: string | null }).live : null;
        if (!ticket) return schedule();
      }
      const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/live?t=${encodeURIComponent(ticket)}`);
      ticket = null; // single use from here on: a reconnect asks for a fresh one
      socket.current = ws;
      ws.onopen = () => {
        tries = 0;
        setConnected(true);
        ping = setInterval(() => ws.readyState === 1 && ws.send("ping"), 30_000);
      };
      ws.onmessage = (m) => {
        if (m.data === "pong") return;
        let e: LiveEvent;
        try {
          e = JSON.parse(String(m.data));
        } catch {
          return;
        }
        if (e.t === "unread") {
          setUnread((v) => (typeof e.n === "number" ? e.n : Math.max(0, v + Number(e.d || 0))));
          const note = e.note as { title?: string; body?: string; href?: string } | null;
          // Messages bring their own notification (below).
          if (note?.title && Number(e.d) > 0 && !note.href?.startsWith("/messages")) void background(note.title, note.body ?? "", `/${lang}${note.href ?? ""}`, "notif");
        }
        if (typeof e.dd === "number") setDm((v) => (typeof e.dm === "number" ? e.dm : Math.max(0, v + Number(e.dd))));
        if (e.t === "msg") {
          const from = e.from as { name?: string } | undefined;
          const msg = e.m as { body?: string } | undefined;
          void background(from?.name ?? "", msg?.body ?? "", `/${lang}/messages/${String(e.c)}`, `dm-${String(e.c).slice(0, 8)}`);
        }
        for (const fn of listeners.current) fn(e);
      };
      ws.onclose = () => {
        clearInterval(ping);
        if (socket.current === ws) socket.current = null;
        setConnected(false);
        schedule();
      };
      ws.onerror = () => ws.close();
    };
    const schedule = () => {
      if (stopped) return;
      tries++;
      // 2s, 4s, 8s … up to a minute; after many failures (no live server) try rarely.
      const wait = tries > 8 ? 5 * 60_000 : Math.min(60_000, 1000 * 2 ** tries);
      retry = setTimeout(connect, wait);
    };
    // Back in the foreground with a dead socket: reconnect now instead of waiting.
    const onVisible = () => {
      if (document.visibilityState === "visible" && !socket.current && !stopped) {
        clearTimeout(retry);
        tries = 0;
        void connect();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    void connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearInterval(ping);
      document.removeEventListener("visibilitychange", onVisible);
      socket.current?.close(1000, "bye");
      socket.current = null;
    };
  }, [uid]);

  const send = useCallback((e: LiveEvent) => {
    if (socket.current?.readyState === 1) socket.current.send(JSON.stringify(e));
  }, []);
  const on = useCallback((fn: Listener) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  const value = useMemo(() => ({ connected, dm, unread, send, on, setDm }), [connected, dm, unread, send, on]);
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

export const useLive = () => useContext(LiveContext);

/** Run `fn` for every live event while mounted. */
export function useLiveEvent(fn: Listener) {
  const { on } = useLive();
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => on((e) => ref.current(e)), [on]);
}

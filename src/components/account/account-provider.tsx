"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { noteAccount } from "@/lib/account-storage";

import { ACCOUNT_HINT_COOKIE } from "@/lib/auth/cookies";

export type Me = {
  id: string;
  name: string;
  username?: string | null;
  image: string | null;
  role: string;
  teacher: boolean;
  staff: boolean;
  /** Member roles (teacher, writer, tutor); see lib/auth/member-roles.ts. */
  roles?: string[];
  needsCode?: boolean;
  email?: string;
  actualRole?: string;
  unread: number;
  /** Conversations with unread messages. */
  dm?: number;
  /** Ticket for the live socket (lib/live/ticket.ts). */
  live?: string | null;
  /** May have a recording turned into text (lib/voice/allowed). */
  voice?: boolean;
};

/** `cached`: the user shown is the last answer kept in this browser, until /api/me confirms it. */
type State = { status: "loading" | "ready"; user: Me | null; cached?: boolean };
type Ctx = State & { refresh: () => Promise<void> };

const AccountContext = createContext<Ctx>({ status: "ready", user: null, refresh: async () => {} });

function hinted(): boolean {
  return document.cookie.split("; ").some((c) => c.startsWith(`${ACCOUNT_HINT_COOKIE}=`));
}

/*
 * The last /api/me answer, kept in this browser so a reload paints the member's header (avatar,
 * tabs, buttons) at once instead of after the request. Only what the header shows; never the live
 * ticket or the e-mail. Dropped when the hint cookie is gone or /api/me says nobody is signed in.
 */
const ME_CACHE = "nd.me";

function readCachedMe(): Me | null {
  try {
    const raw = localStorage.getItem(ME_CACHE);
    // Counts are left at 0 until /api/me answers: an old badge would be wrong.
    return raw ? ({ ...(JSON.parse(raw) as Me), live: null, unread: 0, dm: 0 } as Me) : null;
  } catch {
    return null;
  }
}

/** Also called right after signing in, so the very first page already paints the member's header. */
export function keepMe(user: Me | null) {
  try {
    if (!user) return localStorage.removeItem(ME_CACHE);
    const { id, name, username, image, role, teacher, staff, roles, needsCode, actualRole } = user;
    localStorage.setItem(ME_CACHE, JSON.stringify({ id, name, username, image, role, teacher, staff, roles, needsCode, actualRole }));
  } catch {}
}

/** The account, null when nobody is signed in, undefined when the question itself failed (offline, a server error). */
async function askMe(): Promise<Me | null | undefined> {
  try {
    const res = await fetch("/api/me", { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) return undefined;
    return ((await res.json()) as { user: Me | null }).user;
  } catch {
    return undefined;
  }
}

/** Asks again after a failure: a short hiccup must not make a member look signed out. */
async function fetchMe(): Promise<Me | null | undefined> {
  for (const wait of [1500, 5000]) {
    const user = await askMe();
    if (user !== undefined) return user;
    await new Promise((r) => setTimeout(r, wait));
  }
  return askMe();
}

/**
 * Who is signed in, loaded in the browser after the (cached) page arrives.
 * Without the hint cookie the visitor is anonymous and no request is made.
 */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  // "loading" on the server and on first paint; resolved right after hydration.
  const [state, setState] = useState<State>({ status: "loading", user: null });

  const refresh = useCallback(async () => {
    const user = await fetchMe();
    if (user === undefined) return setState((s) => ({ ...s, status: "ready" }));
    keepMe(user);
    setState({ status: "ready", user });
  }, []);

  useEffect(() => {
    let alive = true;
    if (!hinted()) {
      keepMe(null);
      queueMicrotask(() => alive && setState({ status: "ready", user: null }));
    } else {
      const cached = readCachedMe();
      if (cached) queueMicrotask(() => alive && setState((s) => (s.status === "loading" ? { status: "ready", user: cached, cached: true } : s)));
      fetchMe().then((user) => {
        if (!alive) return;
        // No answer at all: keep showing the member this browser knew.
        if (user === undefined) return setState((s) => (s.user ? s : { status: "ready", user: null, cached: true }));
        keepMe(user);
        setState({ status: "ready", user });
      });
    }
    return () => {
      alive = false;
    };
  }, []);

  // Mirrors the head script so CSS can hide the login button / brand name before hydration.
  useEffect(() => {
    if (state.status !== "ready" || state.cached) return;
    if (state.user) document.documentElement.dataset.account = "in";
    else delete document.documentElement.dataset.account;
    if (state.user?.roles?.includes("writer")) document.documentElement.dataset.writer = "1";
    else delete document.documentElement.dataset.writer;
    // Another account in this browser since last time: drop the previous person's local data.
    noteAccount(state.user?.id ?? null);
  }, [state]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): Ctx {
  return useContext(AccountContext);
}

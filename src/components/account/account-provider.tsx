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
};

type State = { status: "loading" | "ready"; user: Me | null };
type Ctx = State & { refresh: () => Promise<void> };

const AccountContext = createContext<Ctx>({ status: "ready", user: null, refresh: async () => {} });

function hinted(): boolean {
  return document.cookie.split("; ").some((c) => c.startsWith(`${ACCOUNT_HINT_COOKIE}=`));
}

async function fetchMe(): Promise<Me | null> {
  try {
    const res = await fetch("/api/me", { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) return null;
    return ((await res.json()) as { user: Me | null }).user;
  } catch {
    return null;
  }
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
    setState({ status: "ready", user });
  }, []);

  useEffect(() => {
    let alive = true;
    if (!hinted()) {
      queueMicrotask(() => alive && setState({ status: "ready", user: null }));
    } else {
      fetchMe().then((user) => alive && setState({ status: "ready", user }));
    }
    return () => {
      alive = false;
    };
  }, []);

  // Mirrors the head script so CSS can hide the login button / brand name before hydration.
  useEffect(() => {
    if (state.status !== "ready") return;
    if (state.user) document.documentElement.dataset.account = "in";
    else delete document.documentElement.dataset.account;
    // Another account in this browser since last time: drop the previous person's local data.
    noteAccount(state.user?.id ?? null);
  }, [state]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): Ctx {
  return useContext(AccountContext);
}

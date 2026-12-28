"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { openLogin } from "@/components/auth/login-dialog";
import type { ReactorLabels } from "@/components/community/reactors-sheet";
import type { Reaction } from "@/lib/community/reaction-kinds";

/*
 * The reader's reactions and saves for every quote on the page. Lists are cached for everyone, so
 * this asks once (in batches) which of the visible quotes the reader has reacted to or saved.
 */
type State = {
  /** The reader's reaction to each quote they reacted to. */
  mine: Record<string, Reaction>;
  saved: Set<string>;
  likes: Record<string, number>;
  track: (ids: string[]) => void;
  react: (id: string, kind: Reaction | null, baseLikes: number) => void;
  save: (id: string, on?: boolean) => void;
  /** Quotes put away with "fewer like this", until undone. */
  fewer: Set<string>;
  setFewer: (id: string, on: boolean) => void;
  /** Shared by every quote on the page: what the reactions are called, and the "who reacted" sheet's words. */
  names: ReactorLabels & { chooseReaction: string };
  loginHref: string;
};

const Ctx = createContext<State | null>(null);

export function QuoteStateProvider({ loginHref, names, children }: { loginHref: string; names: State["names"]; children: ReactNode }) {
  const [mine, setMine] = useState<Record<string, Reaction>>({});
  const [saved, setSaved] = useState<Set<string>>(() => new Set());
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [fewer, putFewer] = useState<Set<string>>(() => new Set());
  const signedIn = useRef<boolean | null>(null);
  const asked = useRef(new Set<string>());
  const queue = useRef(new Set<string>());
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(async () => {
    while (queue.current.size) {
      const ids = [...queue.current].slice(0, 60);
      ids.forEach((i) => queue.current.delete(i));
      try {
        const r = await fetch("/api/quotes/state", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids }) });
        if (!r.ok) return;
        const d = (await r.json()) as { signedIn: boolean; saved: string[]; mine: Record<string, Reaction> };
        signedIn.current = d.signedIn;
        setMine((m) => ({ ...d.mine, ...m }));
        if (d.saved.length) setSaved((s) => new Set([...s, ...d.saved]));
        if (!d.signedIn) return;
      } catch {
        return; /* offline: buttons still work on click */
      }
    }
  }, []);

  const track = useCallback(
    (ids: string[]) => {
      // Logged-out readers: one answer is enough to know there is nothing to fetch.
      if (signedIn.current === false) return;
      for (const id of ids) {
        if (asked.current.has(id)) continue;
        asked.current.add(id);
        queue.current.add(id);
      }
      if (!queue.current.size) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), 120);
    },
    [flush],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const send = useCallback(
    async (id: string, body: object) => {
      const r = await fetch(`/api/quotes/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
      if (r?.status === 401) {
        signedIn.current = false;
        openLogin(loginHref);
      }
      if (!r?.ok) return null;
      signedIn.current = true;
      return (await r.json().catch(() => null)) as { likes: number } | null;
    },
    [loginHref],
  );

  const react = useCallback(
    async (id: string, kind: Reaction | null, baseLikes: number) => {
      if (signedIn.current === false) return openLogin(loginHref);
      const was = mine[id];
      const before = likes[id] ?? baseLikes;
      const put = (k: Reaction | null | undefined) =>
        setMine((m) => {
          const n = { ...m };
          if (k) n[id] = k;
          else delete n[id];
          return n;
        });
      put(kind);
      setLikes((l) => ({ ...l, [id]: Math.max(0, before + (kind ? 1 : 0) - (was ? 1 : 0)) }));
      const d = await send(id, { action: "like", on: !!kind, kind: kind ?? undefined });
      if (d) return setLikes((l) => ({ ...l, [id]: d.likes }));
      put(was);
      setLikes((l) => ({ ...l, [id]: before }));
    },
    [mine, likes, loginHref, send],
  );

  const save = useCallback(
    async (id: string, on = !saved.has(id)) => {
      if (signedIn.current === false) return openLogin(loginHref);
      const flip = (v: boolean) =>
        setSaved((s) => {
          const n = new Set(s);
          if (v) n.add(id);
          else n.delete(id);
          return n;
        });
      flip(on);
      if (!(await send(id, { action: "save", on }))) flip(!on);
    },
    [saved, loginHref, send],
  );

  const setFewer = useCallback(
    (id: string, on: boolean) =>
      putFewer((s) => {
        const n = new Set(s);
        if (on) n.add(id);
        else n.delete(id);
        return n;
      }),
    [],
  );

  const value = useMemo(
    () => ({ mine, saved, likes, track, names, loginHref, fewer, setFewer, react: (id: string, k: Reaction | null, b: number) => void react(id, k, b), save: (id: string, on?: boolean) => void save(id, on) }),
    [mine, saved, likes, track, names, loginHref, fewer, setFewer, react, save],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useQuoteState() {
  const v = useContext(Ctx);
  if (!v) throw new Error("QuoteStateProvider missing");
  return v;
}

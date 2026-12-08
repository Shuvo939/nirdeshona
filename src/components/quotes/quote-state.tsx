"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { openLogin } from "@/components/auth/login-dialog";

/*
 * The reader's likes and saves for every quote on the page. Lists are cached for everyone, so
 * this asks once (in batches) which of the visible quotes the reader has liked or saved.
 */
type State = {
  liked: Set<string>;
  saved: Set<string>;
  likes: Record<string, number>;
  track: (ids: string[]) => void;
  toggle: (id: string, action: "like" | "save", baseLikes: number) => void;
};

const Ctx = createContext<State | null>(null);

export function QuoteStateProvider({ loginHref, children }: { loginHref: string; children: ReactNode }) {
  const [liked, setLiked] = useState<Set<string>>(() => new Set());
  const [saved, setSaved] = useState<Set<string>>(() => new Set());
  const [likes, setLikes] = useState<Record<string, number>>({});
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
        const d = (await r.json()) as { signedIn: boolean; liked: string[]; saved: string[] };
        signedIn.current = d.signedIn;
        if (d.liked.length) setLiked((s) => new Set([...s, ...d.liked]));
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

  const toggle = useCallback(
    async (id: string, action: "like" | "save", baseLikes: number) => {
      if (signedIn.current === false) return openLogin(loginHref);
      const set = action === "like" ? liked : saved;
      const setter = action === "like" ? setLiked : setSaved;
      const on = !set.has(id);
      const flip = (v: boolean) =>
        setter((s) => {
          const n = new Set(s);
          if (v) n.add(id);
          else n.delete(id);
          return n;
        });
      flip(on);
      const before = likes[id] ?? baseLikes;
      if (action === "like") setLikes((l) => ({ ...l, [id]: Math.max(0, before + (on ? 1 : -1)) }));
      try {
        const r = await fetch(`/api/quotes/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, on }) });
        if (r.status === 401) {
          signedIn.current = false;
          flip(!on);
          if (action === "like") setLikes((l) => ({ ...l, [id]: before }));
          return openLogin(loginHref);
        }
        if (!r.ok) throw new Error(String(r.status));
        const d = (await r.json()) as { likes: number };
        signedIn.current = true;
        setLikes((l) => ({ ...l, [id]: d.likes }));
      } catch {
        flip(!on);
        if (action === "like") setLikes((l) => ({ ...l, [id]: before }));
      }
    },
    [liked, saved, likes, loginHref],
  );

  const value = useMemo(() => ({ liked, saved, likes, track, toggle: (id: string, a: "like" | "save", b: number) => void toggle(id, a, b) }), [liked, saved, likes, track, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useQuoteState() {
  const v = useContext(Ctx);
  if (!v) throw new Error("QuoteStateProvider missing");
  return v;
}

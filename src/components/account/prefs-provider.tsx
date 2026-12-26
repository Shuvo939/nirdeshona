"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { savePrefs } from "@/app/actions/prefs";
import { accountKey } from "@/lib/account-storage";
import { EXAM_PICK_COOKIE, formatPick } from "@/lib/exam/pick";
import { DEFAULT_PREFS, normalizePrefs, UI_KEY, uiOf, type Prefs } from "@/lib/prefs/defs";

import { useAccount } from "./account-provider";

type Mine = { prefs: Prefs; kind: string | null; level: string | null; group: string | null; adFree: boolean };
type Ctx = Mine & { ready: boolean; save: (patch: Partial<Prefs>) => Promise<boolean> };

const EMPTY: Mine = { prefs: DEFAULT_PREFS, kind: null, level: null, group: null, adFree: false };
const PrefsContext = createContext<Ctx>({ ...EMPTY, ready: false, save: async () => false });

/** A copy older than this is refreshed from the server (another device may have changed it). */
const FRESH_MS = 20 * 60_000;
const KEY = "nd.prefs.v1";

function applyUi(p: Prefs | null) {
  const d = document.documentElement.dataset;
  if (p && p.text !== "md") d.text = p.text;
  else delete d.text;
  if (p?.motion === "reduce") d.motion = "reduce";
  else delete d.motion;
  try {
    if (p) localStorage.setItem(UI_KEY, JSON.stringify(uiOf(p)));
  } catch {
    /* private mode */
  }
}

function readCopy(userId: string): (Mine & { at: number }) | null {
  try {
    const raw = JSON.parse(localStorage.getItem(accountKey(KEY, userId)) ?? "null");
    return raw && typeof raw === "object" ? { ...EMPTY, ...raw, prefs: normalizePrefs(raw.prefs) } : null;
  } catch {
    return null;
  }
}
function writeCopy(userId: string, m: Mine) {
  try {
    localStorage.setItem(accountKey(KEY, userId), JSON.stringify({ ...m, at: Date.now() }));
  } catch {
    /* private mode */
  }
}

/**
 * The member's own layout and display choices in the browser (tab bar, shortcuts, text size,
 * Disha and chat bubbles). Pages are cached for everyone, so this comes from a copy kept in this
 * browser and is refreshed from /api/me/prefs when older than 20 minutes.
 */
export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const { status, user } = useAccount();
  const [mine, setMine] = useState<Mine & { for: string | null }>({ ...EMPTY, for: null });

  useEffect(() => {
    if (status !== "ready") return;
    if (!user) {
      queueMicrotask(() => setMine({ ...EMPTY, for: null }));
      applyUi(null);
      return;
    }
    const copy = readCopy(user.id);
    if (copy) {
      queueMicrotask(() => setMine({ ...copy, for: user.id }));
      applyUi(copy.prefs);
    }
    if (copy && Date.now() - copy.at < FRESH_MS) return;
    let alive = true;
    fetch("/api/me/prefs", { cache: "no-store", credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: (Mine & { ok: boolean }) | null) => {
        if (!alive || !j?.ok) return;
        const m: Mine = { prefs: normalizePrefs(j.prefs), kind: j.kind, level: j.level, group: j.group, adFree: !!j.adFree };
        writeCopy(user.id, m);
        setMine({ ...m, for: user.id });
        applyUi(m.prefs);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [status, user]);

  // The remembered exam level (lib/exam/pick.ts): set from this member's setup, cleared on sign-out.
  useEffect(() => {
    if (status !== "ready") return;
    if (user && mine.for !== user.id) return;
    const v = user && mine.level ? formatPick(mine.level, mine.group) : null;
    const now = document.cookie.match(/(?:^|; )nd\.exlvl=([^;]*)/)?.[1] ?? null;
    if (v === now) return;
    document.cookie = v ? `${EXAM_PICK_COOKIE}=${v}; Path=/; Max-Age=31536000; SameSite=Lax` : `${EXAM_PICK_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  }, [status, user, mine.for, mine.level, mine.group]);

  const save = useCallback(
    async (patch: Partial<Prefs>) => {
      if (!user) return false;
      // Shown at once; the server's normalised answer replaces it.
      const optimistic = normalizePrefs({ ...mine.prefs, ...patch });
      setMine((m) => ({ ...m, prefs: optimistic }));
      applyUi(optimistic);
      const res = await savePrefs(patch as Record<string, unknown>).catch(() => ({ ok: false as const }));
      if (!res.ok) return false;
      const next = { prefs: res.prefs, kind: mine.kind, level: mine.level, group: mine.group, adFree: mine.adFree };
      writeCopy(user.id, next);
      setMine({ ...next, for: user.id });
      applyUi(res.prefs);
      window.dispatchEvent(new Event("nd:prefs"));
      return true;
    },
    [user, mine],
  );

  const value = useMemo<Ctx>(() => {
    const own = mine.for && user && mine.for === user.id;
    return { ...(own ? mine : EMPTY), ready: !!own, save };
  }, [mine, user, save]);

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): Ctx {
  return useContext(PrefsContext);
}

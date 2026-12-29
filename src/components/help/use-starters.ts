"use client";

import { useEffect, useState } from "react";

const KEEP = 10 * 60_000;

export type ChatStart = {
  starters: string[];
  /** The reader's weakest chapters. */
  weak?: string[];
  /** Credits a study answer takes (signed in). */
  cost?: number;
  /** The owner's greeting; the built-in one when empty. */
  hello?: string | null;
  notice?: { text: string; href: string | null } | null;
  /** Disha isn't answering here: why, in words. */
  closed?: { why: "off" | "page" | "guest"; text: string };
};

function kept(key: string): ChatStart | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(key) ?? "null") as { at: number; start: ChatStart } | null;
    return v && Date.now() - v.at < KEEP ? v.start : null;
  } catch {
    return null;
  }
}

/**
 * How an empty chat with Disha begins for this reader on this page (GET /api/help/starters; for a guest from the public files), asked for
 * only while one is on screen and kept for ten minutes. Null while loading; the fixed questions if it fails.
 */
export function useStarters(on: boolean, path: string, locale: "bn" | "en", userId: string | null, fallback: string[]): ChatStart | null {
  const key = `nd.sathi.start:${userId ?? "guest"}:${locale}:${path}`;
  const [got, setGot] = useState<{ key: string; start: ChatStart | null } | null>(null);
  useEffect(() => {
    if (!on) return;
    const stop = new AbortController();
    const load = async () => {
      let start = kept(key);
      // A guest's start is worked out on the device: it wakes no server.
      if (!start && !userId) start = (await import("@/lib/browser/disha-local").then((m) => m.openLocal({ userId, level: null, locale }).then((ok) => (ok ? m.guestStart(path) : null))).catch(() => null)) ?? null;
      if (!start) {
        const r = await fetch(`/api/help/starters?locale=${locale}&path=${encodeURIComponent(path)}`, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(4000)]) });
        start = r.ok ? ((await r.json()) as ChatStart) : null;
        // A closed Disha may be back any minute: that isn't kept.
        if (start?.starters.length) sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), start }));
      }
      setGot({ key, start });
    };
    load().catch(() => !stop.signal.aborted && setGot({ key, start: null }));
    return () => stop.abort();
  }, [on, key, path, locale, userId]);
  if (got?.key !== key) return null;
  return got.start && (got.start.closed || got.start.starters.length) ? got.start : { ...got.start, starters: fallback };
}

"use client";

import { useEffect, useState } from "react";

const KEEP = 10 * 60_000;

function kept(key: string): string[] | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(key) ?? "null") as { at: number; list: string[] } | null;
    return v && Date.now() - v.at < KEEP ? v.list : null;
  } catch {
    return null;
  }
}

/**
 * Disha's first questions for this reader on this page (GET /api/help/starters), asked for only while
 * an empty chat is on screen and kept for ten minutes. Null while loading; the fixed ones if it fails.
 */
export function useStarters(on: boolean, path: string, locale: "bn" | "en", userId: string | null, fallback: string[]): string[] | null {
  const key = `nd-starters:${userId ?? "guest"}:${locale}:${path}`;
  const [got, setGot] = useState<{ key: string; list: string[] | null } | null>(null);
  useEffect(() => {
    if (!on) return;
    const stop = new AbortController();
    const load = async () => {
      let list = kept(key);
      if (!list) {
        const r = await fetch(`/api/help/starters?locale=${locale}&path=${encodeURIComponent(path)}`, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(4000)]) });
        list = r.ok ? ((await r.json()) as { starters: string[] }).starters : null;
        if (list?.length) sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), list }));
      }
      setGot({ key, list: list?.length ? list : null });
    };
    load().catch(() => !stop.signal.aborted && setGot({ key, list: null }));
    return () => stop.abort();
  }, [on, key, path, locale]);
  return got?.key === key ? (got.list ?? fallback) : null;
}

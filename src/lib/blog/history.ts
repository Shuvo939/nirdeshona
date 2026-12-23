"use client";

import type { RankSignals } from "./rank";

/*
 * The reader's blog history, kept only in their own browser (no account needed, nothing sent
 * except to rank their own feed): posts opened and shown, topic and writer interest, hidden posts.
 */
const KEY = "nd.feed.v1";
const CAP = 300;

type Store = Required<Omit<RankSignals, "me" | "following" | "groups">>;

const empty = (): Store => ({ read: {}, seen: {}, hidden: [], cats: {}, authors: {}, less: {} });

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...(JSON.parse(raw) as Partial<Store>) } : empty();
  } catch {
    return empty();
  }
}

/** Keeps the newest/biggest entries so the store stays small. */
function trim(r: Record<string, number>, cap = CAP) {
  const e = Object.entries(r);
  return e.length <= cap ? r : Object.fromEntries(e.sort((a, b) => b[1] - a[1]).slice(0, cap));
}

function save(s: Store) {
  try {
    s.read = trim(s.read);
    s.seen = trim(s.seen);
    s.hidden = s.hidden.slice(-CAP);
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode or full */
  }
}

const bump = (r: Record<string, number>, k: string | null | undefined, by: number) => {
  if (k) r[k] = Math.round(((r[k] ?? 0) * 0.97 + by) * 100) / 100;
};

export const feedHistory = {
  signals: (): RankSignals => load(),
  /** Opened a post: +interest in its topic and writer. `weight` grows when they stay to read. */
  read(p: { id: string; cat: string | null; author: string | null }, weight = 1) {
    const s = load();
    s.read[p.id] = Date.now();
    bump(s.cats, p.cat, weight);
    bump(s.authors, p.author, weight * 0.7);
    save(s);
  },
  /** Shown in the feed for a moment. */
  seen(id: string) {
    const s = load();
    if (s.read[id]) return;
    s.seen[id] = (s.seen[id] ?? 0) + 1;
    save(s);
  },
  /** Reacted, commented or saved from the feed. */
  engaged(p: { id: string; cat: string | null; author: string | null }) {
    const s = load();
    bump(s.cats, p.cat, 2);
    bump(s.authors, p.author, 1.5);
    save(s);
  },
  hide(p: { id: string; cat: string | null }, less: boolean) {
    const s = load();
    if (!s.hidden.includes(p.id)) s.hidden.push(p.id);
    if (less && p.cat) s.less[p.cat] = (s.less[p.cat] ?? 0) + 1;
    save(s);
  },
  unhide(p: { id: string; cat: string | null }, less: boolean) {
    const s = load();
    s.hidden = s.hidden.filter((x) => x !== p.id);
    if (less && p.cat && s.less[p.cat]) s.less[p.cat] = Math.max(0, s.less[p.cat] - 1);
    save(s);
  },
};

"use client";

import { accountKey } from "@/lib/account-storage";
import type { LessonPart } from "@/lib/ict/left";

/*
 * What goes from a course's page to its server (docs/SCALE_BUILD.md, PR 6).
 *   later()  small things (a part tried, a lab opened, "I am here"): kept together and sent after half a minute or when the page is left
 *   sure()   a finished lesson, a result, a challenge: sent at once, and kept on this device until the server has answered
 */
export type Small = { lesson: string; part: LessonPart } | { activity: "lab" | "run"; n?: number } | { seen: string };

const WAIT = 30_000;
const MAX = 60;
const waiting = new Map<string, Small[]>();
let timer: number | undefined;
let listening = false;

const same = (a: Small, b: Small) => ("part" in a && "part" in b ? a.part === b.part && a.lesson === b.lesson : ("seen" in a && "seen" in b) || ("activity" in a && "activity" in b && a.activity === b.activity));

function add(api: string, s: Small) {
  const list = waiting.get(api) ?? [];
  const at = list.findIndex((x) => same(x, s));
  if (at < 0) list.push(s);
  else if ("activity" in s) list[at] = { activity: s.activity, n: ((list[at] as { n?: number }).n ?? 1) + (s.n ?? 1) };
  else list[at] = s;
  waiting.set(api, list);
}

/** Sends what waits, now. */
export function flush() {
  window.clearTimeout(timer);
  timer = undefined;
  for (const [api, all] of [...waiting]) {
    waiting.delete(api);
    for (let i = 0; i < all.length; i += MAX) {
      const batch = all.slice(i, i + MAX);
      const again = () => (batch.forEach((s) => add(api, s)), start());
      // `keepalive`: goes on after the page has been closed.
      void fetch(`${api}/progress`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ batch }), keepalive: true }).then((r) => (r.status >= 500 || r.status === 429) && again(), again);
    }
  }
}

function start() {
  timer ??= window.setTimeout(flush, WAIT);
  if (listening) return;
  listening = true;
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
}

export function later(api: string, s: Small) {
  add(api, s);
  start();
}

/** The parts tried that the server hasn't heard of yet: a state it sends in between must not take them away. */
export const partsWaiting = (api: string) => (waiting.get(api) ?? []).filter((s) => "part" in s);

/* ---------- what must arrive ---------- */

type Kept = { id: string; api: string; path: string; body: Record<string, unknown>; at: number };
const KEY = "nd.study.outbox";
/** A result older than this says nothing any more. */
const KEEP = 14 * 86400_000;

function kept(uid: string): Kept[] {
  try {
    const l = JSON.parse(localStorage.getItem(accountKey(KEY, uid)) ?? "[]") as Kept[];
    return Array.isArray(l) ? l.filter((k) => k && Date.now() - k.at < KEEP) : [];
  } catch {
    return [];
  }
}
function write(uid: string, list: Kept[]) {
  try {
    if (list.length) localStorage.setItem(accountKey(KEY, uid), JSON.stringify(list.slice(-50)));
    else localStorage.removeItem(accountKey(KEY, uid));
  } catch {
    /* no room: it is still being sent */
  }
}

/** Being sent by this page right now. */
const onWay = new Set<string>();

async function send(uid: string, k: Kept): Promise<Response | null> {
  onWay.add(k.id);
  const r = await fetch(`${k.api}/${k.path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(k.body), keepalive: JSON.stringify(k.body).length < 50_000 }).catch(() => null);
  onWay.delete(k.id);
  // Taken, or refused for good. No answer, a server that is down, too many at once or signed out for a moment: it stays for the next time.
  if (r && r.status < 500 && r.status !== 429 && r.status !== 401) write(uid, kept(uid).filter((x) => x.id !== k.id));
  return r;
}

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => (b % 36).toString(36)).join("");

/** Sends it now and keeps it until it has arrived; the id lets the server count it once, however often it comes. */
export function sure(uid: string, api: string, path: string, body: Record<string, unknown>): Promise<Response | null> {
  const id = newId();
  const k: Kept = { id, api, path, body: { ...body, id }, at: Date.now() };
  write(uid, [...kept(uid), k]);
  return send(uid, k);
}

let resending = false;
/** What an earlier visit couldn't send, one after another. True when something arrived (the page's state is old then). */
export async function resend(uid: string, api: string): Promise<boolean> {
  if (resending) return false;
  resending = true;
  let arrived = false;
  try {
    for (const k of kept(uid).filter((x) => x.api === api && !onWay.has(x.id))) {
      const r = await send(uid, k);
      if (!r || r.status >= 500) break;
      arrived ||= r.ok;
    }
  } finally {
    resending = false;
  }
  return arrived;
}

"use client";

import { feedHistory, feedPrefs } from "@/lib/blog/history";

import { SAID, type FeedEvent } from "./learn-rules";

/*
 * The browser half of the feed's learning: cards and post pages report what the reader did here.
 * Everyone's history is kept in their own browser (lib/blog/history.ts); a signed-in member's also
 * goes, in small batches, to /api/feed/events so "For you" follows them on every device.
 */

export type Signal = { type: FeedEvent; item?: string; ms?: number; topic?: string; author?: string; q?: string; /** Asking Disha: a chapter or subject they are stuck in. */ stuck?: string };
/** The post, for the browser's own history. */
type Post = { id: string; cat?: string | null; author?: string | null };

const queue: Signal[] = [];
let timer: number | undefined;
let bound = false;

const member = () => typeof document !== "undefined" && document.documentElement.dataset.account === "in";

function flush() {
  window.clearTimeout(timer);
  timer = undefined;
  if (!queue.length) return;
  const events = queue.splice(0, 60);
  void fetch("/api/feed/events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ events }), keepalive: true }).catch(() => {});
  if (queue.length) flush();
}

function bind() {
  if (bound) return;
  bound = true;
  // Leaving or switching away: send what's left right away.
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
}

/** Sends these now (and what was waiting) and resolves when stored — for changes the feed reloads after. */
export async function sendNow(events: Signal[]): Promise<void> {
  if (!member()) return;
  queue.push(...events);
  window.clearTimeout(timer);
  timer = undefined;
  const all = queue.splice(0, queue.length);
  for (let i = 0; i < all.length; i += 60)
    await fetch("/api/feed/events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ events: all.slice(i, i + 60) }) }).catch(() => {});
}

/** Reports one thing the reader did. Topic and writer go along for the browser's own history only. */
export function feedSignal(e: Signal, post?: Post) {
  if (typeof window === "undefined") return;
  if (!SAID.includes(e.type) && feedPrefs.get().learn === false) return;
  const who = post ? { id: post.id, cat: post.cat ?? null, author: post.author ?? null } : null;
  if (who) {
    if (e.type === "impression") feedHistory.seen(who.id);
    else if (e.type === "open" || e.type === "read") feedHistory.read(who, e.type === "read" ? 1.5 : 1);
    else if (e.type === "dwell" && (e.ms ?? 0) >= 3500) feedHistory.tune(who.cat, (e.ms ?? 0) >= 12_000 ? 1 : 0.4);
    else if (e.type === "like" || e.type === "comment" || e.type === "save" || e.type === "share" || e.type === "copy" || e.type === "picture") feedHistory.engaged(who);
    else if (e.type === "more") feedHistory.tune(who.cat, 4);
  }
  if (e.type === "not_topic") feedHistory.tune(e.topic, -6);
  if (e.type === "visit") feedHistory.tune(e.topic, 1);
  if (e.type === "follow_topic") feedHistory.tune(e.topic, 6);
  if (!member()) return;
  bind();
  // One "dwell" per card is enough; a big batch goes at once.
  queue.push(e);
  if (queue.length >= 40) flush();
  else if (timer === undefined && e.type !== "impression") timer = window.setTimeout(flush, 4000);
}

/**
 * An exam, a course or a lesson was opened: a quiet interest in its subject and level, once a day
 * per topic in this browser, so going back and forth says nothing more.
 */
export function visitTopics(topics: string[]) {
  const day = new Date().toISOString().slice(0, 10);
  for (const topic of topics) {
    const k = `nd.visit.${topic}`;
    try {
      if (localStorage.getItem(k) === day) continue;
      localStorage.setItem(k, day);
    } catch {
      continue;
    }
    feedSignal({ type: "visit", topic });
  }
}

let lastSearch = "";
/** A search the reader followed through: its topics and words count, once for the same search. */
export function searchSignal(q: string) {
  const term = q.trim().slice(0, 100);
  if (term.length < 3 || term === lastSearch) return;
  lastSearch = term;
  feedSignal({ type: "search", q: term });
}

/**
 * Time a card spends in view (at least half on screen, the page visible): reported as one "dwell"
 * when it leaves the screen, and any tap on a link inside it as "open". Returns a cleanup.
 */
export function watchCard(el: HTMLElement, post: Post | null, on: { shown?: () => void; stay?: (ms: number) => void } = {}): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  let since = 0;
  let total = 0;
  let look: number | undefined;
  const stop = () => {
    if (since) total += performance.now() - since;
    since = 0;
  };
  const report = () => {
    stop();
    window.clearTimeout(look);
    if (total >= 3500 && post) feedSignal({ type: "dwell", item: post.id, ms: Math.round(total) }, post);
    if (total >= 3500) on.stay?.(total);
    total = 0;
  };
  const io = new IntersectionObserver(
    ([x]) => {
      if (x?.isIntersecting && document.visibilityState === "visible") {
        since = performance.now();
        if (on.shown) look = window.setTimeout(on.shown, 1000);
      }
      else report();
    },
    { threshold: 0.5 },
  );
  io.observe(el);
  const vis = () => (document.visibilityState === "visible" ? undefined : report());
  const click = (ev: MouseEvent) => {
    const a = (ev.target as Element | null)?.closest?.("a[href]");
    if (post && a && el.contains(a)) feedSignal({ type: "open", item: post.id }, post);
  };
  document.addEventListener("visibilitychange", vis);
  el.addEventListener("click", click);
  return () => {
    report();
    io.disconnect();
    document.removeEventListener("visibilitychange", vis);
    el.removeEventListener("click", click);
  };
}

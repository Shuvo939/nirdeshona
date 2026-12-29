"use client";

import { feedHistory } from "@/lib/blog/history";
import { SAYING, type FeedEvent } from "@/lib/feed/learn-rules";
import type { UseKind } from "@/lib/feed/priority-rules";
import { feedSignal, watchCard } from "@/lib/feed/signals";
import { countUse } from "@/lib/feed/use";

import type { QuoteView } from "./quote-item";

/*
 * What a reader does with a quote, for the site's one feed memory (lib/feed/signals.ts). A quiet quote
 * (faith, politics: lib/quotes/quiet.ts) is never reported, not even to the reader's own browser. Beside that,
 * each use counts for the quote itself (lib/feed/use.ts), quiet or not: that says nothing about the reader.
 */
type Q = Pick<QuoteView, "id" | "quiet" | "categorySlug" | "authorSlug">;

const post = (q: Q) => (q.quiet ? null : { id: `s:${q.id}`, cat: q.categorySlug ? SAYING + q.categorySlug : null, author: q.authorSlug ? `q.${q.authorSlug}` : null });

/** Read this long, a quote was more than passed. */
const STAYED = 8000;
const USES: Partial<Record<FeedEvent, UseKind>> = { impression: "shown", read: "stay", like: "like", save: "save", share: "share", copy: "copy", picture: "picture" };

export function quoteSignal(type: FeedEvent, q: Q, ms?: number) {
  const use = type === "dwell" && (ms ?? 0) >= STAYED ? "stay" : USES[type];
  if (use) countUse(`s:${q.id}`, use);
  const p = post(q);
  if (p) feedSignal({ type, item: p.id, ms }, p);
}

/** Fewer like this, or the way back. */
export function quoteLess(q: Q, on: boolean) {
  const p = post(q);
  if (!p) return;
  if (on) countUse(p.id, "less");
  if (on) feedHistory.hide(p, true);
  else feedHistory.unhide(p, true);
  feedSignal({ type: on ? "less" : "unhide", item: p.id });
}

/** Time on the card and taps on it; returns the cleanup. */
export function watchQuote(el: HTMLElement | null, q: Q): (() => void) | undefined {
  if (!el) return undefined;
  return watchCard(el, post(q), { shown: () => quoteSignal("impression", q), stay: (ms) => ms >= STAYED && countUse(`s:${q.id}`, "stay") });
}

/** This browser has learned something about quotes. */
export function knowsQuotes(): boolean {
  const s = feedHistory.signals();
  return Object.keys(s.cats ?? {}).some((k) => k.startsWith(SAYING)) || Object.keys(s.authors ?? {}).some((k) => k.startsWith("q."));
}

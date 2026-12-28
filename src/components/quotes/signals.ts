"use client";

import { feedHistory } from "@/lib/blog/history";
import { SAYING, type FeedEvent } from "@/lib/feed/learn-rules";
import { feedSignal, watchCard } from "@/lib/feed/signals";

import type { QuoteView } from "./quote-item";

/*
 * What a reader does with a quote, for the site's one feed memory (lib/feed/signals.ts). A quiet quote
 * (faith, politics: lib/quotes/quiet.ts) is never reported, not even to the reader's own browser.
 */
type Q = Pick<QuoteView, "id" | "quiet" | "categorySlug" | "authorSlug">;

const post = (q: Q) => (q.quiet ? null : { id: `s:${q.id}`, cat: q.categorySlug ? SAYING + q.categorySlug : null, author: q.authorSlug ? `q.${q.authorSlug}` : null });

export function quoteSignal(type: FeedEvent, q: Q, ms?: number) {
  const p = post(q);
  if (p) feedSignal({ type, item: p.id, ms }, p);
}

/** Fewer like this, or the way back. */
export function quoteLess(q: Q, on: boolean) {
  const p = post(q);
  if (!p) return;
  if (on) feedHistory.hide(p, true);
  else feedHistory.unhide(p, true);
  feedSignal({ type: on ? "less" : "unhide", item: p.id });
}

/** Time on the card and taps on it; returns the cleanup. */
export function watchQuote(el: HTMLElement | null, q: Q): (() => void) | undefined {
  const p = post(q);
  return el && p ? watchCard(el, p) : undefined;
}

/** This browser has learned something about quotes. */
export function knowsQuotes(): boolean {
  const s = feedHistory.signals();
  return Object.keys(s.cats ?? {}).some((k) => k.startsWith(SAYING)) || Object.keys(s.authors ?? {}).some((k) => k.startsWith("q."));
}

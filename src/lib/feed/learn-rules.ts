/*
 * How the feed learns (pure rules; lib/feed/learn.ts stores them, lib/blog/rank.ts uses them).
 *
 * Like Medium or Quora, nothing is asked: every post carries topics (its blog topic, its group, its
 * tags, "qa" for questions), a writer and a kind, and what the reader does with it moves their
 * interest in each — a lot for a save or a comment, a little for a few seconds of reading in the
 * feed, below zero for "less like this". Interest fades by half every 45 days, so the feed follows
 * what they care about now, not a year ago.
 */

export const FEED_EVENTS = [
  "impression", // on screen long enough to be read (lib/attention.ts)
  "dwell", // time spent on the card in the feed (ms)
  "open", // opened the post, its writer or its group from the card
  "read", // stayed on the post's own page
  "like",
  "comment",
  "save",
  "share",
  "hide",
  "unhide",
  "more", // "show more like this"
  "less", // "show less like this"
  "not_topic", // "not interested in <topic>"
  "follow_topic",
  "unfollow_topic", // forget a topic either way (also undoes "not interested")
  "mute", // never show this writer
  "unmute",
] as const;
export type FeedEvent = (typeof FEED_EVENTS)[number];

/** What the store needs per post. */
export type ItemMeta = { topics: string[]; author: string | null; kind: ItemKind };
export type ItemKind = "article" | "post" | "question";

export const HALF_LIFE_DAYS = 45;
/** At or below these, a topic is "not interested" and a writer is muted: left out of the feed. */
export const BLOCKED = -30;
export const MUTED = -500;

type W = { topic: number; author: number; kind: number };
const W0: W = { topic: 0, author: 0, kind: 0 };

/** Interest moved by one event on a post. Topics share the topic weight (a post with three tags is not worth triple). */
export function weightsFor(type: FeedEvent, ms = 0): W {
  switch (type) {
    case "dwell":
      // A glance is nothing; reading the card in the feed is a quiet "yes", more the longer they stay.
      if (ms < 3500) return W0;
      if (ms < 12_000) return { topic: 0.4, author: 0.3, kind: 0.15 };
      return { topic: 1, author: 0.7, kind: 0.3 };
    case "open":
      return { topic: 1, author: 0.8, kind: 0.3 };
    case "read":
      return { topic: 2, author: 1.5, kind: 0.5 };
    case "like":
      return { topic: 3, author: 2.5, kind: 0.5 };
    case "comment":
      return { topic: 4, author: 3, kind: 0.8 };
    case "save":
      return { topic: 4, author: 2.5, kind: 0.6 };
    case "share":
      return { topic: 4, author: 2, kind: 0.6 };
    case "hide":
      return { topic: -2, author: -1.5, kind: -0.3 };
    case "unhide":
      return { topic: 2, author: 1.5, kind: 0.3 };
    case "more":
      return { topic: 6, author: 3, kind: 0.6 };
    case "less":
      return { topic: -6, author: -3, kind: -0.6 };
    default:
      return W0;
  }
}

/** Interest changes (key → delta) for one event on one post. */
export function deltasFor(type: FeedEvent, meta: ItemMeta, ms = 0): Record<string, number> {
  const w = weightsFor(type, ms);
  const out: Record<string, number> = {};
  if (!w.topic && !w.author && !w.kind) return out;
  const topics = [...new Set(meta.topics)].slice(0, 6);
  // The first topic (blog topic or group) carries most; tags share the rest.
  topics.forEach((t, i) => {
    const share = i === 0 ? 1 : 0.5 / Math.max(1, topics.length - 1);
    out[`t:${t}`] = (out[`t:${t}`] ?? 0) + w.topic * share;
  });
  if (meta.author) out[`a:${meta.author}`] = w.author;
  out[`k:${meta.kind}`] = w.kind;
  return out;
}

/** A score last written `days` ago, faded to today. */
export function decayed(score: number, days: number): number {
  return score * Math.pow(0.5, Math.max(0, days) / HALF_LIFE_DAYS);
}

/** Free-text tags of a member's post as topics: "#physics". */
export function tagTopic(tag: string): string | null {
  const t = tag.trim().toLowerCase().replace(/^#+/, "").replace(/\s+/g, "-").slice(0, 40);
  return t ? `#${t}` : null;
}

export type Profile = {
  topics: Record<string, number>;
  authors: Record<string, number>;
  kinds: Record<string, number>;
  /** Topics the reader said "not interested" to, and writers they muted. */
  blocked: string[];
  muted: string[];
};

/** Rows (key, faded score) → the profile the ranking uses. */
export function toProfile(rows: { key: string; score: number }[]): Profile {
  const p: Profile = { topics: {}, authors: {}, kinds: {}, blocked: [], muted: [] };
  for (const { key, score } of rows) {
    const k = key.slice(2);
    if (key.startsWith("t:")) {
      if (score <= BLOCKED) p.blocked.push(k);
      else p.topics[k] = score;
    } else if (key.startsWith("a:")) {
      if (score <= MUTED) p.muted.push(k);
      else p.authors[k] = score;
    } else if (key.startsWith("k:")) p.kinds[k] = score;
  }
  return p;
}

/** Enough learned to rank by it (otherwise the feed asks for a few topics to start). */
export function isThin(p: Profile): boolean {
  const pos = Object.values(p.topics).filter((v) => v > 0.5).length;
  return pos < 2;
}

/** Why a post is in this reader's feed — the first that applies, as on Facebook's "Why am I seeing this?". */
export type Why = { code: "following" | "group" | "topic" | "writer" | "peers" | "popular" | "new" | "explore"; topic?: string };

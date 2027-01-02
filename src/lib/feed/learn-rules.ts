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
  "copy",
  "picture", // made a picture of a quote
  "hide",
  "unhide",
  "more", // "show more like this"
  "less", // "show less like this"
  "not_topic", // "not interested in <topic>"
  "follow_topic",
  "boost_topic", // the feed sheet's "more" on a topic
  "lower_topic", // … and "less"
  "unfollow_topic", // forget a topic either way (also undoes "not interested")
  "mute", // never show this writer
  "unmute",
  "visit", // opened an exam, a course or a lesson, or answered a question: its subject (a topic, no post)
  "ask", // asked Disha: the subject of it, and where they are stuck (lib/help/chat-signals.ts), never the question
  "search", // searched the site: the topics and words of the search, never the text itself
] as const;
export type FeedEvent = (typeof FEED_EVENTS)[number];

/** What the reader said outright. Everything else is learned from what they do, and stops when they turn learning off. */
export const SAID: readonly FeedEvent[] = ["hide", "unhide", "more", "less", "not_topic", "follow_topic", "boost_topic", "lower_topic", "unfollow_topic", "mute", "unmute"];

/** What the store needs per post. */
/** `words`: what the post is about beyond its topics (lib/feed/keywords.ts). */
export type ItemMeta = { topics: string[]; words?: string[]; author: string | null; kind: ItemKind };
export type ItemKind = "article" | "post" | "question" | "quote";

/** Topics of quotes ("say:courage") are a taste of their own: they never order the posts, nor the posts' topics the quotes. */
export const SAYING = "say:";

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
    case "picture":
      return { topic: 5, author: 3, kind: 0.6 };
    case "copy":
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
  // Each word moves a little; a theme shows when several posts share it.
  for (const x of (meta.words ?? []).slice(0, 8)) out[`w:${x}`] = w.topic * 0.35;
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
  /** Words of what they read, search for and write about themselves. */
  words?: Record<string, number>;
  /** Topics the reader said "not interested" to, and writers they muted. */
  blocked: string[];
  muted: string[];
};

/** Rows (key, faded score) → the profile the ranking uses. */
export function toProfile(rows: { key: string; score: number }[]): Profile {
  const p: Profile = { topics: {}, authors: {}, kinds: {}, words: {}, blocked: [], muted: [] };
  for (const { key, score } of rows) {
    const k = key.slice(2);
    if (key.startsWith("t:")) {
      if (score <= BLOCKED) p.blocked.push(k);
      else p.topics[k] = score;
    } else if (key.startsWith("a:")) {
      if (score <= MUTED) p.muted.push(k);
      else p.authors[k] = score;
    } else if (key.startsWith("k:")) p.kinds[k] = score;
    else if (key.startsWith("w:")) p.words![k] = score;
  }
  return p;
}

/** Enough learned to rank by it (otherwise the feed asks for a few topics to start). */
export function isThin(p: Profile): boolean {
  const pos = Object.values(p.topics).filter((v) => v > 0.5).length;
  return pos < 2;
}

/** Why a post is in this reader's feed — the first that applies, as on Facebook's "Why am I seeing this?". */
export type Why = { code: "following" | "group" | "topic" | "writer" | "class" | "peers" | "popular" | "new" | "explore"; topic?: string };

/** The group category that fits a member's level ("class-9" → "ssc", "du-admission" → "admission"). */
export function levelCategory(level: string | null | undefined): string | null {
  if (!level) return null;
  if (/^class-(9|10)$/.test(level) || level === "ssc") return "ssc";
  if (/^class-(11|12)$/.test(level) || level === "hsc") return "hsc";
  if (level.includes("admission")) return "admission";
  if (["job", "bcs", "bank-job", "primary-teacher"].includes(level)) return "job";
  return null;
}

const STREAM: Record<string, string> = { science: "science", commerce: "commerce", humanities: "arts", arts: "arts" };

export type GroupLike = { slug: string; category: string; memberCount: number; postCount: number; joined?: boolean };

/**
 * Groups in the order that fits this member: the ones they joined first, then by what the feed
 * learned (time spent on a group's posts, likes, "more like this"), their level and stream, and a
 * little by how lively a group is. A visitor gets the liveliest first.
 */
export function rankGroups<G extends GroupLike>(groups: G[], ctx: { topics?: Record<string, number>; level?: string | null; stream?: string | null }): G[] {
  const max = Math.max(0, ...Object.values(ctx.topics ?? {}));
  const cat = levelCategory(ctx.level);
  const stream = ctx.stream ? STREAM[ctx.stream] : null;
  const score = (g: G) => {
    let s = 0.3 * Math.log1p(g.memberCount) + 0.2 * Math.log1p(g.postCount);
    const learned = ctx.topics?.[g.slug] ?? 0;
    if (max > 0) s += 3 * Math.max(-1, Math.min(1, learned / max));
    if (cat && g.category === cat) {
      s += 2;
      if (stream && g.slug.endsWith(`-${stream}`)) s += 1.2;
      else if (g.slug.endsWith("-general")) s += 0.6;
    }
    return s;
  };
  return groups
    .map((g, i) => ({ g, s: score(g), i }))
    .sort((a, b) => Number(!!b.g.joined) - Number(!!a.g.joined) || b.s - a.s || a.i - b.i)
    .map((x) => x.g);
}

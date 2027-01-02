import { SAYING, type Profile, type Why } from "@/lib/feed/learn-rules";

/*
 * The "for you" order of the blog feed. Pure and deterministic (given a seed), so it is tested
 * and runs the same on any server.
 *
 * score = quality × freshness × affinity × social × novelty × jitter, then a diversity pass so the same
 * topic or writer does not fill the screen. Signals come from the reader's own history (kept in
 * their browser) plus, when signed in, what the feed learned about them on every device
 * (lib/feed/learn.ts: time on posts, opens, likes, comments, saves, shares, hides, "more / less
 * like this") and what readers like them engaged with.
 */

export type RankCandidate = {
  id: string;
  categorySlug: string | null;
  authorId: string | null;
  publishedAt: Date | string | null;
  views: number;
  reactions: number;
  comments: number;
  saves: number;
  /** A member's post or question (community), not a blog article. */
  member?: boolean;
  /** Who wrote it, even when posted anonymously (only to keep the reader's own posts from filling their feed). */
  ownerId?: string | null;
  /** Every topic of the post (blog topic or group first, then "qa", "#tags"); categorySlug when absent. */
  topics?: string[];
  /** What it is about, in single words (lib/feed/keywords.ts). */
  words?: string[];
  kind?: "article" | "post" | "question" | "quote";
  /** A question nobody has answered yet. */
  unanswered?: boolean;
  /** What the thing itself is worth here and today (lib/feed/priority-rules.ts × season.ts); 1 = middling. */
  lift?: number;
  /** Whom it is written for ("ssc", "hsc", "admission", "job"); none = everyone. */
  levels?: string[];
};

export type RankSignals = {
  /** Posts the reader opened (id → time). */
  read?: Record<string, number>;
  /** Posts shown in the feed without being opened (id → times). */
  seen?: Record<string, number>;
  /** When it was last shown (id → time), as a visitor's browser keeps it. */
  seenAt?: Record<string, number>;
  /** Posts the reader hid. */
  hidden?: string[];
  /** Interest per topic and per writer (higher = more). */
  cats?: Record<string, number>;
  authors?: Record<string, number>;
  /** Words of the reader's own profile text. */
  words?: Record<string, number>;
  /** "Show fewer like this" per topic. */
  less?: Record<string, number>;
  /** The signed-in reader, the people they follow and the groups they joined (slugs): the social graph, as on Facebook. */
  me?: string | null;
  following?: string[];
  groups?: string[];
  /** The reader's own feed settings (older browsers; kept for "mute this writer" without an account). */
  prefs?: FeedPrefs;
  /** Learned on the server for a signed-in member (topics, writers, kinds; blocked topics, muted writers). */
  profile?: Profile;
  /** "Readers like you also engaged with": post id → strength. */
  peers?: Record<string, number>;
  /** Like what the reader lately liked, by meaning (lib/meaning/feed.ts): post id → 0..1. */
  alike?: Record<string, number>;
  /** The reader answers questions (Quora's "questions for you"): unanswered ones in their topics come up. */
  answerer?: boolean;
  /** The reader's own exam level ("ssc", "hsc", "admission", "job"), when they said it. */
  level?: string | null;
};

export type FeedPrefs = {
  /** Topics to see more of, and fewer of. */
  more?: string[];
  fewer?: string[];
  /** Writers the reader muted: never in their feed. */
  muted?: string[];
  /** People's posts vs articles: 0 articles mostly … 2 people mostly (1 = as it is). */
  people?: number;
  /** "new" newest first-ish, "popular" proven posts, "balanced" both. */
  timing?: "new" | "balanced" | "popular";
  /** Leave out posts already read. */
  skipRead?: boolean;
  /** Activity cards (questions, exams, courses …) the reader wants fewer of (lib/feed/activity-rules.ts). */
  off?: string[];
  /** False: this browser doesn't learn from what the reader does either. */
  learn?: boolean;
  /** How much the order changes on every refresh. */
  variety?: "low" | "normal" | "high";
};

const JITTER = { low: 0.12, normal: 0.35, high: 0.8 } as const;

/** The most that likeness by meaning may add. */
const ALIKE = 0.15;

const DAY = 86_400_000;

/** Stable 0..1 from a string (FNV-1a). */
export function unit(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 0xffffffff;
}

const maxOf = (r: Record<string, number> | undefined) => Math.max(0, ...Object.values(r ?? {}));

const topicsOf = (c: RankCandidate) => (c.topics?.length ? c.topics : c.categorySlug ? [c.categorySlug] : []);

/** Interest in a post's topics, writer and kind, each roughly −3…1 (1 = the reader's favourite). */
type Ctx = { topics: Record<string, number>; tMax: number; authors: Record<string, number>; aMax: number; kinds: Record<string, number>; kMax: number; pMax: number; learned: boolean; words: Record<string, number>; wMax: number };

/** How telling a word is: one in every other post says little, one in a few posts a lot. */
function rarity(cands: RankCandidate[]): (w: string) => number {
  const n = new Map<string, number>();
  for (const c of cands) for (const w of c.words ?? []) n.set(w, (n.get(w) ?? 0) + 1);
  return (w) => Math.min(1, Math.log(1 + cands.length / (n.get(w) ?? 1)) / Math.log(1 + Math.max(2, cands.length) / 2));
}

function context(s: RankSignals, rare: (w: string) => number = () => 1, sayings = false): Ctx {
  const topics: Record<string, number> = { ...(s.profile?.topics ?? {}) };
  // The browser's own history counts too (all a visitor has; a member's first days on a device).
  for (const [k, v] of Object.entries(s.cats ?? {})) topics[k] = (topics[k] ?? 0) + v * 0.6;
  for (const k of s.prefs?.more ?? []) topics[k] = (topics[k] ?? 0) + 10;
  // The strongest interest sets the scale, so quotes and posts are measured apart.
  for (const k of Object.keys(topics)) if (k.startsWith(SAYING) !== sayings) delete topics[k];
  const authors: Record<string, number> = { ...(s.profile?.authors ?? {}) };
  for (const [k, v] of Object.entries(s.authors ?? {})) authors[k] = (authors[k] ?? 0) + v * 0.6;
  for (const k of Object.keys(authors)) if (k.startsWith("q.") !== sayings) delete authors[k];
  const words: Record<string, number> = {};
  for (const src of [s.profile?.words, s.words]) for (const [k, v] of Object.entries(src ?? {})) if (v > 0) words[k] = (words[k] ?? 0) + v * rare(k);
  const kinds = Object.fromEntries(Object.entries(s.profile?.kinds ?? {}).filter(([k]) => (k === "quote") === sayings));
  return { topics, tMax: maxOf(topics), authors, aMax: maxOf(authors), kinds, kMax: maxOf(kinds), pMax: maxOf(s.peers), learned: maxOf(topics) > 0, words, wMax: maxOf(words) };
}

/** Levels close enough that one's posts help the other: how much of the lift is left. */
const NEAR: Record<string, Record<string, number>> = {
  ssc: { hsc: 0.55 },
  hsc: { admission: 0.95, ssc: 0.35 },
  admission: { hsc: 0.85, job: 0.35 },
  job: { admission: 0.4 },
};

/**
 * Written for this reader's level or not: an SSC student's feed is not filled with bank-job tips.
 * Posts for everyone stay as they are; a group they joined or a topic they read lifts the damping.
 */
export function levelFit(levels: string[] | undefined, mine: string | null | undefined): number {
  if (!mine || !levels?.length) return 1;
  if (levels.includes(mine)) return 1.5;
  return Math.max(0.15, ...levels.map((l) => NEAR[mine]?.[l] ?? 0.15));
}

/** What "less like this" weighs for somebody we know nothing else about yet (a dislike with no like to set it against). */
const UNMET = 10;
const rel = (v: number, max: number) => (max > 0 ? Math.max(-3, Math.min(1, v / max)) : v < 0 ? Math.max(-3, v / UNMET) : 0);

function interest(c: RankCandidate, s: RankSignals, x: Ctx) {
  const ts = topicsOf(c);
  // The strongest topic leads; the rest add a little (a post in two of your topics beats one in one).
  const vals = ts.map((t) => rel(x.topics[t] ?? 0, x.tMax)).sort((a, b) => b - a);
  const neg = Math.min(0, ...vals);
  const topic = (vals[0] ?? 0) > 0 ? vals[0] + 0.25 * vals.slice(1).filter((v) => v > 0).reduce((a, b) => a + b, 0) : 0;
  const writer = c.authorId ? rel(x.authors[c.authorId] ?? 0, x.aMax) : 0;
  const kind = c.kind ? rel(x.kinds[c.kind] ?? 0, x.kMax) : 0;
  const peer = x.pMax > 0 ? Math.min(1, (s.peers?.[c.id] ?? 0) / x.pMax) : 0;
  const unknown = ts.length > 0 && ts.every((t) => !(t in x.topics));
  // Two or three of their strongest words make a full match; one common word hardly counts.
  const word = x.wMax > 0 ? Math.min(1, (c.words ?? []).reduce((a, w) => a + (x.words[w] ?? 0), 0) / (2 * Math.max(2, x.wMax))) : 0;
  return { topic, neg, writer, kind, peer, word, unknown };
}

export function scorePost(c: RankCandidate, s: RankSignals, now: number, seed: string, x: Ctx = context(s)): number {
  const published = c.publishedAt ? new Date(c.publishedAt).getTime() : now - 365 * DAY;
  const ageDays = Math.max(0, (now - published) / DAY);
  // Engagement, with comments and saves worth more than a passing view.
  const P = s.prefs ?? {};
  const timing = P.timing ?? "balanced";
  const quality = Math.pow(1 + Math.log1p(0.15 * c.views + 3 * c.reactions + 5 * c.comments + 4 * c.saves), timing === "popular" ? 1.5 : 1);
  // Gravity: new posts get a lift that fades over days, never to zero (faster when the reader wants new).
  const freshness = Math.pow(ageDays + 1.5, timing === "new" ? -1.15 : timing === "popular" ? -0.4 : -0.7);

  const cat = c.categorySlug ?? "";
  const i = interest(c, s, x);
  let affinity = 1 + 1.1 * Math.max(0, i.topic) + 0.6 * Math.max(0, i.writer) + 0.25 * Math.max(0, i.kind);
  // Below zero ("less like this", hidden, skipped): a steep drop, so it really goes away.
  if (i.neg < 0) affinity *= Math.exp(1.6 * i.neg);
  if (i.writer < 0) affinity *= Math.exp(1.2 * i.writer);
  if (i.kind < 0) affinity *= Math.exp(0.5 * i.kind);
  affinity *= Math.pow(0.55, Math.min(4, s.less?.[cat] ?? 0));
  if (cat && P.fewer?.includes(cat)) affinity *= 0.3;
  // A little room to discover: topics the reader hasn't met yet aren't buried under known ones.
  if (x.learned && i.unknown) affinity *= 1.15;
  affinity *= 1 + 0.6 * i.word;
  // Readers with the same taste liked it.
  affinity *= 1 + 0.7 * i.peer;
  // About the same as what they lately liked. Small, and never for what they want less of or have already read.
  if (i.neg >= 0 && i.writer >= 0 && !(s.less?.[cat] ?? 0) && !s.read?.[c.id]) affinity *= 1 + ALIKE * Math.min(1, s.alike?.[c.id] ?? 0);
  // Someone who answers sees open questions in their own topics first.
  if (s.answerer && c.unanswered && i.topic > 0.15) affinity *= 1.45;

  // People first (Facebook-style): others' posts beat publisher articles, friends and own groups beat
  // strangers; the reader's own posts only stay on top for a couple of hours after posting.
  let social = 1;
  if (c.member) social *= 1.35 * Math.pow(Math.min(2, Math.max(0, P.people ?? 1)) || 0.15, 1.2);
  if (c.authorId && s.following?.includes(c.authorId)) social *= 1.7;
  if (c.member && c.categorySlug && s.groups?.includes(c.categorySlug)) social *= 1.3;
  if (s.me && (c.ownerId ?? c.authorId) === s.me) social *= ageDays < 2 / 24 ? 2 : 0.3;

  const fit = levelFit(c.levels, s.level);
  if (fit > 1) affinity *= fit;
  else if (fit < 1 && !(c.categorySlug && s.groups?.includes(c.categorySlug)) && !(c.authorId && s.following?.includes(c.authorId))) affinity *= Math.max(fit, Math.min(0.9, i.topic));

  let novelty = 1;
  if (s.read?.[c.id]) novelty = 0.08;
  else if (s.seen?.[c.id]) novelty = Math.pow(0.85, Math.min(4, s.seen[c.id]));

  // A new seed on every refresh: a fresh mix like Facebook's.
  const amp = JITTER[P.variety ?? "normal"];
  const jitter = 1 - amp / 2 + amp * unit(`${seed}:${c.id}`);
  return quality * freshness * affinity * social * novelty * jitter * (c.lift ?? 1);
}

/** Why this post is in the reader's feed: the strongest reason that holds. */
export function whyOf(c: RankCandidate, s: RankSignals, now: number, x: Ctx = context(s)): Why {
  if (c.authorId && s.following?.includes(c.authorId)) return { code: "following" };
  if (c.member && c.categorySlug && s.groups?.includes(c.categorySlug)) return { code: "group", topic: c.categorySlug };
  const i = interest(c, s, x);
  if (i.topic >= 0.25) {
    const ts = topicsOf(c);
    const best = ts.reduce((a, b) => ((x.topics[b] ?? 0) > (x.topics[a] ?? 0) ? b : a), ts[0]);
    return { code: "topic", topic: best };
  }
  if (i.writer >= 0.3) return { code: "writer" };
  if (levelFit(c.levels, s.level) > 1) return { code: "class" };
  if (i.peer >= 0.2) return { code: "peers" };
  const age = c.publishedAt ? (now - new Date(c.publishedAt).getTime()) / DAY : 99;
  if (age < 2) return { code: "new" };
  if (c.reactions + c.comments + c.saves >= 3) return { code: "popular" };
  return { code: "explore" };
}

/** How far down the diversity pass may look for a change, and how much a repeat 1, 2, 3 … cards back costs. */
const WINDOW = 40;
const TOPIC_AGAIN = [0.45, 0.7, 0.85];
const WRITER_AGAIN = [0.35, 0.6, 0.75, 0.9];

/** Ranked ids, hidden posts removed. */
export function rankFeed(cands: RankCandidate[], s: RankSignals, opts: { now: number; seed: string; why?: Record<string, Why> }): string[] {
  const hidden = new Set(s.hidden ?? []);
  const muted = new Set([...(s.prefs?.muted ?? []), ...(s.profile?.muted ?? [])]);
  const blocked = new Set(s.profile?.blocked ?? []);
  const skipRead = !!s.prefs?.skipRead;
  const x = context(s, rarity(cands), cands[0]?.kind === "quote");
  const pool = cands
    .filter((c) => !hidden.has(c.id) && !(c.authorId && muted.has(c.authorId)) && !(skipRead && s.read?.[c.id]) && !topicsOf(c).some((t) => blocked.has(t)))
    .map((c) => ({ c, score: scorePost(c, s, opts.now, opts.seed, x) }));
  pool.sort((a, b) => b.score - a.score);
  // Diversity: pick greedily from well below the top, damping what repeats the last few cards: the
  // same writer (hardest), the same topic, and the same kind (group posts and blog posts alternate).
  const out: string[] = [];
  const recent: RankCandidate[] = [];
  while (pool.length) {
    let best = 0;
    let bestScore = -1;
    for (let i = 0; i < Math.min(pool.length, WINDOW); i++) {
      const { c, score } = pool[i];
      let adj = score;
      for (let k = 0; k < recent.length; k++) {
        const r = recent[recent.length - 1 - k]; // k cards back
        if (c.categorySlug && r.categorySlug === c.categorySlug) adj *= TOPIC_AGAIN[k] ?? 1;
        // The same writer twice in a row is damped hard, so one busy account can't fill the screen.
        if (c.authorId && r.authorId === c.authorId) adj *= WRITER_AGAIN[k] ?? 1;
      }
      if (recent.length > 1 && recent.slice(-2).every((r) => !!r.member === !!c.member)) adj *= 0.6;
      if (adj > bestScore) {
        bestScore = adj;
        best = i;
      }
    }
    const [pick] = pool.splice(best, 1);
    out.push(pick.c.id);
    if (opts.why && out.length <= 400) opts.why[pick.c.id] = whyOf(pick.c, s, opts.now, x);
    recent.push(pick.c);
    if (recent.length > WRITER_AGAIN.length) recent.shift();
  }
  return out;
}

/**
 * The team's blog in the mixed feed: in the ranked order, but never more than two or three posts by
 * people in a row without one, while there is a blog post this reader hasn't opened. Everything else
 * keeps its place.
 */
export function blendBlog(ids: string[], o: { blog: (id: string) => boolean; fresh: (id: string) => boolean; seed: string }): string[] {
  const waiting = ids.filter((id) => o.blog(id) && o.fresh(id));
  const used = new Set<string>();
  const out: string[] = [];
  let next = 0;
  // The first one comes after one or two posts, so it is on the first screens.
  let run = 1;
  const limit = () => 2 + Math.round(unit(`${o.seed}:blog:${out.length}`));
  let max = limit();
  const push = (id: string) => {
    out.push(id);
    used.add(id);
    if (o.blog(id)) [run, max] = [0, limit()];
    else run += 1;
  };
  for (const id of ids) {
    if (used.has(id)) continue;
    if (!o.blog(id) && run >= max) {
      while (next < waiting.length && used.has(waiting[next])) next += 1;
      if (next < waiting.length) push(waiting[next]);
    }
    push(id);
  }
  return out;
}

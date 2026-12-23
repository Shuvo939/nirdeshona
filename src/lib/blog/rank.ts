/*
 * The "for you" order of the blog feed. Pure and deterministic (given a seed), so it is tested
 * and runs the same on any server.
 *
 * score = quality × freshness × affinity × social × novelty × jitter, then a diversity pass so the same
 * topic or writer does not fill the screen. Signals come from the reader's own history (kept in
 * their browser) plus, when signed in, their reactions, saves and comments.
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
};

export type RankSignals = {
  /** Posts the reader opened (id → time). */
  read?: Record<string, number>;
  /** Posts shown in the feed without being opened (id → times). */
  seen?: Record<string, number>;
  /** Posts the reader hid. */
  hidden?: string[];
  /** Interest per topic and per writer (higher = more). */
  cats?: Record<string, number>;
  authors?: Record<string, number>;
  /** "Show fewer like this" per topic. */
  less?: Record<string, number>;
  /** The signed-in reader, the people they follow and the groups they joined (slugs): the social graph, as on Facebook. */
  me?: string | null;
  following?: string[];
  groups?: string[];
};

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

export function scorePost(c: RankCandidate, s: RankSignals, now: number, seed: string): number {
  const published = c.publishedAt ? new Date(c.publishedAt).getTime() : now - 365 * DAY;
  const ageDays = Math.max(0, (now - published) / DAY);
  // Engagement, with comments and saves worth more than a passing view.
  const quality = 1 + Math.log1p(0.15 * c.views + 3 * c.reactions + 5 * c.comments + 4 * c.saves);
  // Gravity: new posts get a lift that fades over days, never to zero.
  const freshness = Math.pow(ageDays + 1.5, -0.7);

  const catMax = maxOf(s.cats);
  const authMax = maxOf(s.authors);
  const cat = c.categorySlug ?? "";
  let affinity = 1;
  if (catMax > 0) affinity += 0.9 * ((s.cats?.[cat] ?? 0) / catMax);
  if (authMax > 0 && c.authorId) affinity += 0.5 * ((s.authors?.[c.authorId] ?? 0) / authMax);
  affinity *= Math.pow(0.55, Math.min(4, s.less?.[cat] ?? 0));

  // People first (Facebook-style): others' posts beat publisher articles, friends and own groups beat
  // strangers; the reader's own posts only stay on top for a couple of hours after posting.
  let social = 1;
  if (c.member) social *= 1.35;
  if (c.authorId && s.following?.includes(c.authorId)) social *= 1.7;
  if (c.member && c.categorySlug && s.groups?.includes(c.categorySlug)) social *= 1.3;
  if (s.me && (c.ownerId ?? c.authorId) === s.me) social *= ageDays < 2 / 24 ? 2 : 0.3;

  let novelty = 1;
  if (s.read?.[c.id]) novelty = 0.08;
  else if (s.seen?.[c.id]) novelty = Math.pow(0.85, Math.min(4, s.seen[c.id]));

  const jitter = 0.9 + 0.2 * unit(`${seed}:${c.id}`);
  return quality * freshness * affinity * social * novelty * jitter;
}

/** Ranked ids, hidden posts removed. */
export function rankFeed(cands: RankCandidate[], s: RankSignals, opts: { now: number; seed: string }): string[] {
  const hidden = new Set(s.hidden ?? []);
  const pool = cands.filter((c) => !hidden.has(c.id)).map((c) => ({ c, score: scorePost(c, s, opts.now, opts.seed) }));
  pool.sort((a, b) => b.score - a.score);
  // Diversity: pick greedily, damping posts that repeat the last two topics or the last writer.
  const out: string[] = [];
  const recent: RankCandidate[] = [];
  while (pool.length) {
    let best = 0;
    let bestScore = -1;
    for (let i = 0; i < Math.min(pool.length, 12); i++) {
      const { c, score } = pool[i];
      let adj = score;
      if (c.categorySlug && recent.some((r) => r.categorySlug === c.categorySlug)) adj *= 0.7;
      // The same writer twice in a row is damped hard, so one busy account can't fill the screen.
      if (c.authorId && recent.some((r) => r.authorId === c.authorId)) adj *= recent[recent.length - 1]?.authorId === c.authorId ? 0.55 : 0.8;
      if (adj > bestScore) {
        bestScore = adj;
        best = i;
      }
    }
    const [pick] = pool.splice(best, 1);
    out.push(pick.c.id);
    recent.push(pick.c);
    if (recent.length > 2) recent.shift();
  }
  return out;
}

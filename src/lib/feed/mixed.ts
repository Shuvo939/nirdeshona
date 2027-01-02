import { memo } from "@/lib/memo";
import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";

import { feedByIds, feedCandidates, toFeedPost, viewerSignals } from "@/lib/blog/feed";
import { postPreview } from "@/lib/blog/media";
import { blendBlog, rankFeed, type RankCandidate, type RankSignals } from "@/lib/blog/rank";
import { db } from "@/lib/db";
import { comments, forumGroups, forumThreads, forumVotes, groupMembers, threadBookmarks } from "@/lib/db/schema";
import { postToCard, postsByIds } from "@/lib/forum/groups";
import type { CardThread } from "@/lib/feed/card";
import type { Locale } from "@/lib/i18n/config";
import { followedIds } from "@/lib/people/follows";
import { learned, peerItems, seedTopics, tasteOf } from "@/lib/feed/learn";
import { tagTopic, type Why } from "@/lib/feed/learn-rules";
import { autoTopics, levelsOf, topicsOfText } from "@/lib/feed/auto-topics";
import { keywordsOf } from "@/lib/feed/keywords";
import { topicVocab } from "@/lib/feed/topics";
import { topicsByMeaning } from "@/lib/meaning/feed";

/*
 * The community feed: the team's blog posts and the posts in the groups, in one list. Blog posts keep
 * their ids; a group post is "t:<thread id>". Ranking is the blog's (lib/blog/rank.ts) — engagement,
 * freshness, the reader's interests, novelty, then a diversity pass — with groups as topics, so a
 * member's groups and the writers they engage with come up more.
 */

export const THREAD = "t:";
const isThread = (id: string) => id.startsWith(THREAD);

/**
 * Tabs of the community feed (besides "all"): people the reader follows, group posts and the team's blog posts.
 */
export const FEED_KINDS = ["following", "groups", "blog"] as const;
export type FeedKind = (typeof FEED_KINDS)[number];
export const KIND_PREFIX = "k:";
/** "k:groups" → "groups"; anything else → null. */
export function feedKindOf(cat: string | null | undefined): FeedKind | null {
  if (!cat?.startsWith(KIND_PREFIX)) return null;
  const k = cat.slice(KIND_PREFIX.length);
  return (FEED_KINDS as readonly string[]).includes(k) ? (k as FeedKind) : null;
}

type ThreadCandidate = RankCandidate & { kinds: FeedKind[] };

/** Visible group posts from the last few months, with what ranking needs. */
async function threadCandidates(): Promise<ThreadCandidate[]> {
  // The same for everyone (personal parts are added later); kept 30 s across pages of a scroll.
  return memo("feed:threads", 30_000, threadCandidatesNow);
}

async function threadCandidatesNow(): Promise<ThreadCandidate[]> {
  const [vocab, meant] = await Promise.all([topicVocab(), topicsByMeaning()]);
  const rows = await db
    .select({
      id: forumThreads.id,
      group: forumGroups.slug,
      groupLevel: forumGroups.category,
      authorId: forumThreads.authorId,
      anonymous: forumThreads.anonymous,
      createdAt: forumThreads.createdAt,
      views: forumThreads.viewCount,
      score: forumThreads.score,
      comments: forumThreads.commentCount,
      tags: forumThreads.tags,
      title: forumThreads.title,
      text: sql<string>`left(${forumThreads.body}, 700)`,
    })
    .from(forumThreads)
    .innerJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId))
    .where(and(eq(forumThreads.kind, "post"), eq(forumGroups.active, true), sql`${forumThreads.status} in ('open', 'closed')`, sql`${forumThreads.createdAt} > now() - interval '120 days'`))
    .orderBy(desc(forumThreads.createdAt))
    .limit(400);
  // The same words posted in several groups come once: the newest.
  const said = new Set<string>();
  const fresh = rows.filter((r) => {
    const k = (r.text ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    return !k || (!said.has(k) && !!said.add(k));
  });
  return fresh.map((r) => ({
    // Whom it is for: the group's level; in a general group, what the post itself says.
    levels: r.groupLevel !== "general" ? [r.groupLevel] : levelsOf(autoTopics(r.text ?? "", vocab, "")),
    id: THREAD + r.id,
    // Topic for interest and diversity: the group.
    categorySlug: r.group,
    // What the feed learns from (lib/feed/learn.ts uses the same list): group, "#tags".
    // Plus topics found in its own words (subject, exam level), so an untagged post still has some.
    topics: [r.group, ...r.tags.map(tagTopic), ...topicsOfText(r.text ?? "", vocab, "", meant.get(r.id))].filter((x): x is string => !!x),
    words: keywordsOf(r.title ?? "", r.text ?? ""),
    kind: "post" as const,
    authorId: r.anonymous ? null : r.authorId,
    ownerId: r.authorId,
    member: true,
    publishedAt: r.createdAt,
    views: r.views,
    reactions: Math.max(0, r.score),
    comments: r.comments,
    saves: 0,
    kinds: ["groups" as const],
  }));
}

/** What a signed-in member engaged with outside the blog: their groups, likes, answers, comments. */
async function threadSignals(userId: string): Promise<RankSignals> {
  const [groups, touched, follows] = await Promise.all([
    db
      .select({ slug: forumGroups.slug })
      .from(groupMembers)
      .innerJoin(forumGroups, eq(forumGroups.id, groupMembers.groupId))
      .where(and(eq(groupMembers.userId, userId), eq(groupMembers.banned, false))),
    db.execute<{ id: string; author: string | null; w: number }>(sql`
      select t.id, case when t.anonymous then null else t.author_id end as author, sum(x.w)::int as w
      from (
        select ${forumVotes.targetId} as id, 3 as w from ${forumVotes} where ${forumVotes.userId} = ${userId} and ${forumVotes.targetType} = 'thread' and ${forumVotes.value} > 0
        union all select ${comments.threadId}, 4 from ${comments} where ${comments.userId} = ${userId} and ${comments.threadId} is not null
      ) x join ${forumThreads} t on t.id = x.id
      group by t.id, t.anonymous, t.author_id
      limit 500`),
    followedIds(userId).catch(() => [] as string[]),
  ]);
  const s: Required<Pick<RankSignals, "read" | "cats" | "authors">> = { read: {}, cats: {}, authors: {} };
  for (const g of groups) s.cats[g.slug] = (s.cats[g.slug] ?? 0) + 6;
  // People the reader follows rank higher, as on any social site.
  for (const a of follows) s.authors[a] = (s.authors[a] ?? 0) + 10;
  for (const r of touched) {
    s.read[THREAD + r.id] = 1;
    if (r.author && r.author !== userId) s.authors[r.author] = (s.authors[r.author] ?? 0) + r.w;
  }
  return s;
}

const merge = (...all: (Record<string, number> | undefined)[]) => {
  const out: Record<string, number> = {};
  for (const r of all) for (const [k, v] of Object.entries(r ?? {})) out[k] = (out[k] ?? 0) + v;
  return out;
};

/** A post card in the feed (the shared card shape, lib/feed/card.ts). */
export type FeedThread = CardThread;

/** Cards for thread ids, with the viewer's like. */
export async function threadsByIds(ids: string[], viewer: { id: string; staff: boolean } | null, locale: Locale): Promise<Map<string, FeedThread>> {
  return new Map((await postsByIds(ids, viewer)).map((p) => [p.id, postToCard(p, locale)]));
}

/** Posts the member saved, last saved first, as cards (dashboard → Saved → Posts). */
export async function savedThreads(userId: string, locale: Locale, limit = 100): Promise<FeedThread[]> {
  const rows = await db
    .select({ id: threadBookmarks.threadId })
    .from(threadBookmarks)
    .where(eq(threadBookmarks.userId, userId))
    .orderBy(desc(threadBookmarks.createdAt))
    .limit(limit);
  const ids = rows.map((r) => r.id);
  const by = await threadsByIds(ids, { id: userId, staff: false }, locale);
  return ids.map((id) => by.get(id)).filter((x): x is FeedThread => !!x);
}

/** A member's own posts (their own and in groups; not the anonymous ones), newest first, as feed cards. */
export async function memberPosts(userId: string, viewer: { id: string; staff: boolean } | null, locale: Locale, limit = 20, before?: Date | null): Promise<FeedThread[]> {
  const rows = await db
    .select({ id: forumThreads.id })
    .from(forumThreads)
    .where(
      and(
        eq(forumThreads.authorId, userId),
        eq(forumThreads.kind, "post"),
        eq(forumThreads.anonymous, false),
        sql`${forumThreads.status} in ('open', 'closed')`,
        before ? sql`${forumThreads.createdAt} < ${before}` : undefined,
      ),
    )
    .orderBy(desc(forumThreads.createdAt))
    .limit(limit);
  const ids = rows.map((r) => r.id);
  const by = await threadsByIds(ids, viewer, locale);
  return ids.map((id) => by.get(id)).filter((x): x is FeedThread => !!x);
}

export type MixedItem = ReturnType<typeof toFeedPost> & { thread?: FeedThread };

/** Cards for a mixed page of ids, in order (anything no longer visible is dropped). */
export async function mixedByIds(ids: string[], viewer: { id: string; staff: boolean } | null, locale: Locale): Promise<MixedItem[]> {
  const tIds = ids.filter(isThread).map((x) => x.slice(THREAD.length));
  const [blog, threads] = await Promise.all([feedByIds(ids.filter((x) => !isThread(x))), threadsByIds(tIds, viewer, locale)]);
  const posts = new Map(blog.map((r) => [r.id, toFeedPost(r, locale)]));
  const out: MixedItem[] = [];
  for (const id of ids) {
    if (isThread(id)) {
      const th = threads.get(id.slice(THREAD.length));
      if (th) out.push(threadItem(th));
    } else {
      const p = posts.get(id);
      if (p) out.push(p);
    }
  }
  return out;
}

/** A thread as a feed item: the fields the blog card list needs, plus the thread itself. */
function threadItem(th: FeedThread): MixedItem {
  return {
    id: THREAD + th.id,
    slug: th.id,
    title: th.title ?? "",
    excerpt: postPreview(th.body, 300),
    coverKey: null,
    readingMinutes: 1,
    publishedAt: th.createdAt,
    locale: "bn",
    views: th.views,
    sectionSlug: "community",
    categorySlug: th.group?.slug ?? null,
    categoryName: th.group?.name ?? null,
    author: th.author,
    reactions: th.likes,
    comments: th.comments,
    saves: 0,
    images: [],
    preview: postPreview(th.body, 600),
    thread: th,
  };
}

/** Whom the reader follows and which groups (slugs) they joined. */
async function viewerGraph(userId: string) {
  const [following, groups] = await Promise.all([
    followedIds(userId).catch(() => [] as string[]),
    db
      .select({ slug: forumGroups.slug })
      .from(groupMembers)
      .innerJoin(forumGroups, eq(forumGroups.id, groupMembers.groupId))
      .where(and(eq(groupMembers.userId, userId), eq(groupMembers.banned, false))),
  ]);
  return { following, groups: groups.map((g) => g.slug) };
}

/**
 * Ordered ids for the mixed feed. "foryou": ranked for this reader; "latest": newest first;
 * "popular": most engaged in the last two weeks first.
 */
export async function mixedOrder(opts: {
  locale: Locale;
  blogSectionId: string;
  sort: "foryou" | "latest" | "popular";
  viewer: { id: string } | null;
  signals?: RankSignals;
  seed?: string;
  /** One tab of the feed; none = everything. */
  kind?: FeedKind | null;
  /** The signed-in reader, for the "following" tab (the order itself stays the same for everyone else). */
  follower?: string | null;
  /** The reader's exam level and what they study (lib/feed/activity.ts studyOf), as topics. */
  level?: string | null;
  study?: Record<string, number>;
  /** Filled with why each post is in a "for you" list. */
  why?: Record<string, Why>;
}): Promise<string[]> {
  const kind = opts.kind ?? null;
  if (kind === "following") {
    // Newest first from the people this reader follows: their posts (not anonymous) and blog posts.
    if (!opts.follower) return [];
    const ids = new Set(await followedIds(opts.follower).catch(() => [] as string[]));
    if (!ids.size) return [];
    const [blog, threads] = await Promise.all([feedCandidates(opts.locale, opts.blogSectionId), threadCandidates()]);
    const time = (c: RankCandidate) => (c.publishedAt ? new Date(c.publishedAt).getTime() : 0);
    return [...blog, ...threads]
      .filter((c) => c.authorId && ids.has(c.authorId))
      .sort((a, b) => time(b) - time(a))
      .map((c) => c.id);
  }
  const social = opts.sort === "foryou" && opts.viewer ? viewerGraph(opts.viewer.id).catch(() => ({ following: [] as string[], groups: [] as string[] })) : Promise.resolve({ following: [] as string[], groups: [] as string[] });
  const personal = opts.sort === "foryou" && opts.viewer;
  const memory = personal ? learned(opts.viewer!.id).catch(() => null) : Promise.resolve(null);
  const peers = personal ? peerItems(opts.viewer!.id).catch(() => ({}) as Record<string, number>) : Promise.resolve({} as Record<string, number>);
  const taste = personal ? tasteOf(opts.viewer!.id) : Promise.resolve({} as Record<string, number>);
  const [blog, threads, mineBlog, mineThreads] = await Promise.all([
    kind && kind !== "blog" ? Promise.resolve([] as RankCandidate[]) : feedCandidates(opts.locale, opts.blogSectionId),
    kind === "blog" ? Promise.resolve([] as ThreadCandidate[]) : threadCandidates().then((rows) => (kind ? rows.filter((r) => r.kinds.includes(kind)) : rows)),
    opts.sort === "foryou" && opts.viewer ? viewerSignals(opts.viewer.id, opts.blogSectionId).catch((): RankSignals => ({})) : Promise.resolve({} as RankSignals),
    opts.sort === "foryou" && opts.viewer ? threadSignals(opts.viewer.id).catch((): RankSignals => ({})) : Promise.resolve({} as RankSignals),
  ]);
  const all = [...blog, ...threads];
  const time = (c: RankCandidate) => (c.publishedAt ? new Date(c.publishedAt).getTime() : 0);
  if (opts.sort === "latest") return all.sort((a, b) => time(b) - time(a)).map((c) => c.id);
  if (opts.sort === "popular") {
    const since = Date.now() - 14 * 86_400_000;
    const heat = (c: RankCandidate) => 0.15 * c.views + 3 * c.reactions + 5 * c.comments + 4 * c.saves;
    return all
      .filter((c) => time(c) > since)
      .sort((a, b) => heat(b) - heat(a))
      .concat(all.filter((c) => time(c) <= since).sort((a, b) => heat(b) - heat(a)))
      .map((c) => c.id);
  }
  const s = opts.signals ?? {};
  const [mem, peer, seed, alike] = await Promise.all([memory, peers, personal ? seedTopics(opts.viewer!.id).catch(() => null) : Promise.resolve(null), taste]);
  // Once the feed has learned about this member, likes / saves / comments already went into it
  // (as events); the older tallies only fill in the start.
  const tally = mem && Object.keys(mem.profile.topics).length ? 0.3 : 1;
  const scale = (r: Record<string, number> | undefined) => Object.fromEntries(Object.entries(r ?? {}).map(([k, v]) => [k, v * tally]));
  const signals: RankSignals = {
    read: merge(s.read, mineBlog.read, mineThreads.read, mem?.state.read),
    seen: merge(s.seen, mem?.state.seen),
    hidden: [...(s.hidden ?? []), ...(mem?.state.hidden ?? [])],
    // What their profile says (class, subjects, goal, about text) starts their topics (lib/feed/learn.ts seedTopics).
    cats: merge(s.cats, scale(mineBlog.cats), scale(mineThreads.cats), seed?.topics, opts.study),
    authors: merge(s.authors, scale(mineBlog.authors), scale(mineThreads.authors)),
    words: seed?.words,
    less: s.less,
    prefs: s.prefs,
    profile: mem?.profile,
    peers: peer,
    alike,
    me: opts.viewer?.id ?? null,
    level: opts.level ?? null,
    ...(await social),
  };
  const order = rankFeed(all, signals, { now: Date.now(), seed: opts.seed ?? "x", why: opts.why });
  // The whole feed always has the blog in it: one of its posts after every two or three from people.
  return kind ? order : blendBlog(order, { blog: (id) => !isThread(id), fresh: (id) => !signals.read?.[id], seed: opts.seed ?? "x" });
}

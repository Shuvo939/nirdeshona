import { memo } from "@/lib/memo";
import "server-only";

import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { feedByIds, feedCandidates, toFeedPost, viewerSignals } from "@/lib/blog/feed";
import { postPreview } from "@/lib/blog/media";
import { rankFeed, type RankCandidate, type RankSignals } from "@/lib/blog/rank";
import { db } from "@/lib/db";
import { comments, forumAnswers, forumGroups, forumThreads, forumVotes, groupMembers, threadBookmarks, tutorProfiles, users } from "@/lib/db/schema";
import { postToCard, postsByIds, verifiedTutors, viewerMarks } from "@/lib/forum/groups";
import type { CardThread } from "@/lib/feed/card";
import type { Locale } from "@/lib/i18n/config";
import { followedIds } from "@/lib/people/follows";
import { learned, peerItems, seedTopics } from "@/lib/feed/learn";
import { tagTopic, type Why } from "@/lib/feed/learn-rules";
import { autoTopics } from "@/lib/feed/auto-topics";
import { topicVocab } from "@/lib/feed/topics";

/*
 * The community feed: the team's blog posts, members' own posts, group posts and questions in
 * one list. Blog posts keep their ids; everything else is "t:<thread id>". Ranking is the blog's
 * (lib/blog/rank.ts) — engagement, freshness, the reader's interests, novelty, then a diversity
 * pass — with groups as topics, so a member's groups and the writers they engage with come up more.
 */

export const THREAD = "t:";
const isThread = (id: string) => id.startsWith(THREAD);

/**
 * Tabs of the community feed (besides "all"): people the reader follows, members' own posts, group posts,
 * posts and questions by verified tutors, questions, and the team's blog posts.
 */
export const FEED_KINDS = ["following", "posts", "groups", "tutors", "qa", "blog"] as const;
export type FeedKind = (typeof FEED_KINDS)[number];
export const KIND_PREFIX = "k:";
/** "k:groups" → "groups"; anything else → null. */
export function feedKindOf(cat: string | null | undefined): FeedKind | null {
  if (!cat?.startsWith(KIND_PREFIX)) return null;
  const k = cat.slice(KIND_PREFIX.length);
  return (FEED_KINDS as readonly string[]).includes(k) ? (k as FeedKind) : null;
}

type ThreadCandidate = RankCandidate & { kinds: FeedKind[] };

/** Visible posts and questions from the last few months, with what ranking needs. */
async function threadCandidates(): Promise<ThreadCandidate[]> {
  // The same for everyone (personal parts are added later); kept 30 s across pages of a scroll.
  return memo("feed:threads", 30_000, threadCandidatesNow);
}

async function threadCandidatesNow(): Promise<ThreadCandidate[]> {
  const vocab = await topicVocab();
  const rows = await db
    .select({
      id: forumThreads.id,
      kind: forumThreads.kind,
      group: forumGroups.slug,
      authorId: forumThreads.authorId,
      anonymous: forumThreads.anonymous,
      createdAt: forumThreads.createdAt,
      views: forumThreads.viewCount,
      score: forumThreads.score,
      answers: forumThreads.answerCount,
      comments: forumThreads.commentCount,
      tags: forumThreads.tags,
      title: forumThreads.title,
      text: sql<string>`left(${forumThreads.body}, 700)`,
      tutor: sql<boolean>`exists (select 1 from ${tutorProfiles} tp where tp.user_id = ${forumThreads.authorId} and tp.status = 'verified')`,
    })
    .from(forumThreads)
    .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId))
    .where(and(sql`${forumThreads.status} in ('open', 'closed')`, sql`${forumThreads.createdAt} > now() - interval '120 days'`))
    .orderBy(desc(forumThreads.createdAt))
    .limit(400);
  return rows.map((r) => ({
    id: THREAD + r.id,
    // Topic for interest and diversity: the group, or "qa" for questions, "me" for members' own posts.
    categorySlug: r.kind === "question" ? "qa" : (r.group ?? "me"),
    // What the feed learns from (lib/feed/learn.ts uses the same list): group, "qa", "#tags".
    // Plus topics found in its own words (subject, exam level), so an untagged question still has some.
    topics: [r.group, r.kind === "question" ? "qa" : null, ...r.tags.map(tagTopic), ...autoTopics(r.text ?? "", vocab, r.title ?? "")].filter((x): x is string => !!x),
    unanswered: r.kind === "question" && r.answers === 0,
    kind: r.kind === "question" ? ("question" as const) : ("post" as const),
    authorId: r.anonymous ? null : r.authorId,
    ownerId: r.authorId,
    member: true,
    publishedAt: r.createdAt,
    views: r.views,
    reactions: Math.max(0, r.score),
    comments: r.answers + r.comments,
    saves: 0,
    kinds: [
      r.kind === "question" ? ("qa" as const) : r.group ? ("groups" as const) : ("posts" as const),
      // An anonymous post is not shown as a tutor's.
      ...(r.tutor && !r.anonymous ? (["tutors"] as const) : []),
    ],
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
        union all select ${forumAnswers.threadId}, 4 from ${forumAnswers} where ${forumAnswers.authorId} = ${userId}
        union all select ${comments.threadId}, 4 from ${comments} where ${comments.userId} = ${userId} and ${comments.threadId} is not null
      ) x join ${forumThreads} t on t.id = x.id
      group by t.id, t.anonymous, t.author_id
      limit 500`),
    followedIds(userId).catch(() => [] as string[]),
  ]);
  const s: Required<Pick<RankSignals, "read" | "cats" | "authors" | "answerer">> = { read: {}, cats: {}, authors: {}, answerer: false };
  for (const g of groups) s.cats[g.slug] = (s.cats[g.slug] ?? 0) + 6;
  // People the reader follows rank higher, as on any social site.
  for (const a of follows) s.authors[a] = (s.authors[a] ?? 0) + 10;
  for (const r of touched) {
    s.read[THREAD + r.id] = 1;
    if (r.w >= 4) s.answerer = true;
    if (r.author && r.author !== userId) s.authors[r.author] = (s.authors[r.author] ?? 0) + r.w;
  }
  return s;
}

const merge = (...all: (Record<string, number> | undefined)[]) => {
  const out: Record<string, number> = {};
  for (const r of all) for (const [k, v] of Object.entries(r ?? {})) out[k] = (out[k] ?? 0) + v;
  return out;
};

/** A post or question card in the feed (the shared card shape, lib/feed/card.ts). */
export type FeedThread = CardThread;

/** Cards for thread ids (posts with the viewer's like; questions with their answer count). */
export async function threadsByIds(ids: string[], viewer: { id: string; staff: boolean } | null, locale: Locale): Promise<Map<string, FeedThread>> {
  const out = new Map<string, FeedThread>();
  if (!ids.length) return out;
  const [posts, questions] = await Promise.all([
    postsByIds(ids, viewer),
    db
      .select({ t: forumThreads, a: { id: users.id, name: users.name, image: users.image, username: users.username } })
      .from(forumThreads)
      .innerJoin(users, eq(users.id, forumThreads.authorId))
      .where(and(inArray(forumThreads.id, ids), eq(forumThreads.kind, "question"), sql`${forumThreads.status} in ('open', 'closed')`)),
  ]);
  const [tutors, marks] = await Promise.all([
    verifiedTutors(questions.filter(({ t }) => !t.anonymous).map(({ a }) => a.id)),
    viewerMarks(viewer?.id ?? null, questions.map(({ t }) => t.id)),
  ]);
  for (const p of posts) out.set(p.id, postToCard(p, locale));
  for (const { t, a } of questions) {
    out.set(t.id, {
      kind: "question",
      id: t.id,
      title: t.title,
      body: t.body,
      anonymous: t.anonymous,
      author: t.anonymous && !viewer?.staff ? null : { ...a, tutor: !t.anonymous && tutors.has(a.id) },
      group: null,
      likes: t.score,
      liked: marks.liked.has(t.id),
      comments: t.commentCount,
      answers: t.answerCount,
      solved: !!t.acceptedAnswerId,
      views: t.viewCount,
      createdAt: t.createdAt.toISOString(),
      editedAt: t.editedAt?.toISOString() ?? null,
      pinned: t.pinned,
      mine: viewer?.id === t.authorId,
      saved: marks.saved.has(t.id),
      following: marks.following.has(t.id),
    });
  }
  return out;
}

/** Posts and questions the member saved, last saved first, as cards (dashboard → Saved → Posts). */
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
    comments: th.comments + th.answers,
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
  /** Filled with why each post is in a "for you" list. */
  why?: Record<string, Why>;
}): Promise<string[]> {
  const kind = opts.kind ?? null;
  if (kind === "following") {
    // Newest first from the people this reader follows: their posts, questions (not anonymous) and blog posts.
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
  const [mem, peer, seed] = await Promise.all([memory, peers, personal ? seedTopics(opts.viewer!.id).catch(() => ({})) : Promise.resolve({})]);
  // Once the feed has learned about this member, likes / saves / comments already went into it
  // (as events); the older tallies only fill in the start.
  const tally = mem && Object.keys(mem.profile.topics).length ? 0.3 : 1;
  const scale = (r: Record<string, number> | undefined) => Object.fromEntries(Object.entries(r ?? {}).map(([k, v]) => [k, v * tally]));
  const signals: RankSignals = {
    read: merge(s.read, mineBlog.read, mineThreads.read, mem?.state.read),
    seen: merge(s.seen, mem?.state.seen),
    hidden: [...(s.hidden ?? []), ...(mem?.state.hidden ?? [])],
    // A new member's class and subjects start their topics (lib/feed/learn.ts seedTopics).
    cats: merge(s.cats, scale(mineBlog.cats), scale(mineThreads.cats), seed),
    authors: merge(s.authors, scale(mineBlog.authors), scale(mineThreads.authors)),
    less: s.less,
    prefs: s.prefs,
    profile: mem?.profile,
    peers: peer,
    answerer: !!mineThreads.answerer,
    me: opts.viewer?.id ?? null,
    ...(await social),
  };
  return rankFeed(all, signals, { now: Date.now(), seed: opts.seed ?? "x", why: opts.why });
}

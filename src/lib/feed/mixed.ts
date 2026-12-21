import "server-only";

import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { feedByIds, feedCandidates, toFeedPost, viewerSignals } from "@/lib/blog/feed";
import { postPreview } from "@/lib/blog/media";
import { rankFeed, type RankCandidate, type RankSignals } from "@/lib/blog/rank";
import { db } from "@/lib/db";
import { comments, forumAnswers, forumGroups, forumThreads, forumVotes, groupMembers, tutorProfiles, users } from "@/lib/db/schema";
import { postsByIds } from "@/lib/forum/groups";
import type { Locale } from "@/lib/i18n/config";

/*
 * The community feed: the team's blog posts, members' own posts, group posts and questions in
 * one list. Blog posts keep their ids; everything else is "t:<thread id>". Ranking is the blog's
 * (lib/blog/rank.ts) — engagement, freshness, the reader's interests, novelty, then a diversity
 * pass — with groups as topics, so a member's groups and the writers they engage with come up more.
 */

export const THREAD = "t:";
const isThread = (id: string) => id.startsWith(THREAD);

/**
 * Tabs of the community feed (besides "all"): members' own posts, group posts, posts and questions by
 * verified tutors, questions, and the team's blog posts.
 */
export const FEED_KINDS = ["posts", "groups", "tutors", "qa", "blog"] as const;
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
    authorId: r.anonymous ? null : r.authorId,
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
  const [groups, touched] = await Promise.all([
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
  ]);
  const s: Required<Pick<RankSignals, "read" | "cats" | "authors">> = { read: {}, cats: {}, authors: {} };
  for (const g of groups) s.cats[g.slug] = (s.cats[g.slug] ?? 0) + 6;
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

export type FeedThread = {
  kind: "post" | "question";
  id: string;
  title: string | null;
  preview: string;
  anonymous: boolean;
  author: { id: string; name: string; image: string | null; username: string | null; tutor?: boolean } | null;
  group: { slug: string; name: string } | null;
  likes: number;
  liked: boolean;
  comments: number;
  answers: number;
  solved: boolean;
  views: number;
  createdAt: string;
  mine: boolean;
};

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
  const meta = new Map(
    (await db.select({ id: forumThreads.id, views: forumThreads.viewCount }).from(forumThreads).where(inArray(forumThreads.id, ids))).map((r) => [r.id, r.views]),
  );
  // Verified tutors get a badge on their posts and questions.
  const authorIds = [...new Set([...posts.map((p) => p.author?.id), ...questions.map((q) => q.a.id)].filter((x): x is string => !!x))];
  const tutors = new Set(
    authorIds.length
      ? (await db.select({ id: tutorProfiles.userId }).from(tutorProfiles).where(and(inArray(tutorProfiles.userId, authorIds), eq(tutorProfiles.status, "verified")))).map((r) => r.id)
      : [],
  );
  for (const p of posts) {
    out.set(p.id, {
      kind: "post",
      id: p.id,
      title: null,
      preview: postPreview(p.body, 600),
      anonymous: p.anonymous,
      author: p.author ? { id: p.author.id, name: p.author.name, image: p.author.image, username: p.author.username, tutor: tutors.has(p.author.id) } : null,
      group: p.group ? { slug: p.group.slug, name: locale === "en" ? p.group.nameEn : p.group.nameBn } : null,
      likes: p.likes,
      liked: p.liked,
      comments: p.commentCount,
      answers: 0,
      solved: false,
      views: meta.get(p.id) ?? 0,
      createdAt: p.createdAt,
      mine: p.mine,
    });
  }
  for (const { t, a } of questions) {
    out.set(t.id, {
      kind: "question",
      id: t.id,
      title: t.title,
      preview: postPreview(t.body, 300),
      anonymous: t.anonymous,
      author: t.anonymous && !viewer?.staff ? null : { ...a, tutor: tutors.has(a.id) },
      group: null,
      likes: t.score,
      liked: false,
      comments: t.commentCount,
      answers: t.answerCount,
      solved: !!t.acceptedAnswerId,
      views: t.viewCount,
      createdAt: t.createdAt.toISOString(),
      mine: viewer?.id === t.authorId,
    });
  }
  return out;
}

/** A member's own posts (their own and in groups; not the anonymous ones), newest first, as feed cards. */
export async function memberPosts(userId: string, viewer: { id: string; staff: boolean } | null, locale: Locale, limit = 20): Promise<FeedThread[]> {
  const rows = await db
    .select({ id: forumThreads.id })
    .from(forumThreads)
    .where(and(eq(forumThreads.authorId, userId), eq(forumThreads.kind, "post"), eq(forumThreads.anonymous, false), sql`${forumThreads.status} in ('open', 'closed')`))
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
    excerpt: th.preview,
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
    preview: th.preview,
    thread: th,
  };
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
}): Promise<string[]> {
  const kind = opts.kind ?? null;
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
  const signals: RankSignals = {
    read: merge(s.read, mineBlog.read, mineThreads.read),
    seen: s.seen,
    hidden: s.hidden,
    cats: merge(s.cats, mineBlog.cats, mineThreads.cats),
    authors: merge(s.authors, mineBlog.authors, mineThreads.authors),
    less: s.less,
  };
  return rankFeed(all, signals, { now: Date.now(), seed: opts.seed ?? "x" });
}

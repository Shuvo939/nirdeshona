import { memo } from "@/lib/memo";
import "server-only";

import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { inCategoryTree, shownIn } from "@/lib/content/queries";
import { SHARED, shared } from "@/lib/shared-cache";
import { db } from "@/lib/db";
import { articleReactions, articles, bookmarks, categories, comments, sections, users } from "@/lib/db/schema";
import { publicUrl } from "@/lib/storage/url";

import { autoTopics, levelsOf } from "@/lib/feed/auto-topics";
import { keywordsOf } from "@/lib/feed/keywords";
import { topicVocab } from "@/lib/feed/topics";
import { postImages, postPreview } from "./media";
import type { RankCandidate, RankSignals } from "./rank";
import { BLOG_SECTION } from "./rules";
import type { Locale } from "@/lib/i18n/config";

/*
 * Reads for the blog feed page and the blog post sidebars. Counts come from the live tables
 * (reactions: one per reader per version; comments: visible ones) so a new post starts at zero.
 */

export type FeedSort = "latest" | "popular";

export type FeedItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverKey: string | null;
  readingMinutes: number;
  publishedAt: Date | null;
  locale: string;
  views: number;
  sectionSlug: string;
  categorySlug: string | null;
  categoryNameBn: string | null;
  categoryNameEn: string | null;
  authorId: string | null;
  authorName: string | null;
  authorImage: string | null;
  authorUsername: string | null;
  reactions: number;
  comments: number;
  saves?: number;
  /** Only on feed pages (for pictures and the preview). */
  body?: string;
};

const reactionsOf = sql<number>`(select count(distinct ar.user_id)::int from article_reactions ar where ar.article_id = ${articles.id})`;
const commentsOf = sql<number>`(select count(*)::int from comments c where c.article_id = ${articles.id} and c.status = 'visible')`;

const savesOf = sql<number>`(select count(*)::int from bookmarks b where b.article_id = ${articles.id})`;

const feedCols = {
  id: articles.id,
  slug: articles.slug,
  title: articles.title,
  excerpt: articles.excerpt,
  coverKey: articles.coverKey,
  readingMinutes: articles.readingMinutes,
  publishedAt: articles.publishedAt,
  locale: articles.locale,
  views: articles.views,
  sectionSlug: sections.slug,
  categorySlug: categories.slug,
  categoryNameBn: categories.nameBn,
  categoryNameEn: categories.nameEn,
  authorId: users.id,
  authorName: users.name,
  authorImage: users.image,
  authorUsername: users.username,
  reactions: reactionsOf,
  comments: commentsOf,
};

/** Feed cards also carry the body (pictures and preview are taken from it) and the save count. */
const cardCols = { ...feedCols, body: articles.body, saves: savesOf };

/** One page of the feed (offset paging; the page asks for one extra row to know if there is more). */
export async function feedPosts(opts: { locale: Locale; sectionId?: string; authorId?: string; sort: FeedSort; categoryId?: string | null; limit: number; offset?: number }): Promise<FeedItem[]> {
  // A profile's posts span every section; the blog feed is one section.
  if (!opts.sectionId && !opts.authorId) return [];
  const order =
    opts.sort === "popular"
      ? // engagement, gently decayed by age so last month's hit doesn't stay on top forever
        [desc(sql`(${articles.views} + 8 * ${reactionsOf} + 12 * ${commentsOf}) / power(extract(epoch from (now() - ${articles.publishedAt})) / 86400 + 2, 0.6)`), desc(articles.publishedAt)]
      : [desc(articles.publishedAt)];
  return (await db
    .select(cardCols)
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(
      and(
        opts.sectionId ? eq(articles.sectionId, opts.sectionId) : undefined,
        opts.authorId ? eq(articles.authorId, opts.authorId) : undefined,
        eq(articles.status, "published"),
        shownIn(opts.locale),
        opts.categoryId ? inCategoryTree(opts.categoryId) : undefined,
      ),
    )
    .orderBy(...order)
    .limit(opts.limit)
    .offset(opts.offset ?? 0)) as FeedItem[];
}

/** Most-read posts of the section (sidebar). */
export async function popularPosts(locale: Locale, sectionId: string, limit = 5, exceptId?: string): Promise<FeedItem[]> {
  return (await db
    .select(feedCols)
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(and(eq(articles.sectionId, sectionId), eq(articles.status, "published"), shownIn(locale), exceptId ? sql`${articles.id} <> ${exceptId}` : undefined))
    .orderBy(desc(articles.views), desc(articles.publishedAt))
    .limit(limit)) as FeedItem[];
}

/** Most-read blog posts (homepage community block), looked up by the blog section's slug in one query. */
export async function popularBlogPosts(locale: Locale, limit = 3): Promise<FeedItem[]> {
  return (await db
    .select(feedCols)
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(and(eq(sections.slug, BLOG_SECTION), eq(articles.status, "published"), shownIn(locale)))
    .orderBy(desc(articles.views), desc(articles.publishedAt))
    .limit(limit)) as FeedItem[];
}

export type Writer = { id: string; name: string; image: string | null; username: string | null; posts: number };

/** Writers with the most published posts in the section (sidebar). Shared by everyone for an hour. */
export function activeWriters(sectionId: string, limit = 5): Promise<Writer[]> {
  return sharedWriters(sectionId, limit);
}
const sharedWriters = shared("blog:writers", [SHARED.content], 3600, (sectionId: string, limit: number) => activeWritersNow(sectionId, limit));

async function activeWritersNow(sectionId: string, limit: number): Promise<Writer[]> {
  return db
    .select({ id: users.id, name: users.name, image: users.image, username: users.username, posts: sql<number>`count(*)::int` })
    .from(articles)
    .innerJoin(users, eq(users.id, articles.authorId))
    .where(and(eq(articles.sectionId, sectionId), eq(articles.status, "published")))
    .groupBy(users.id)
    .orderBy(desc(sql`count(*)`), desc(sql`max(${articles.publishedAt})`))
    .limit(limit);
}

/** Other posts by the same writer (post page sidebar). */
export async function moreByAuthor(locale: Locale, authorId: string, exceptId: string, limit = 4): Promise<FeedItem[]> {
  return (await db
    .select(feedCols)
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(and(eq(articles.authorId, authorId), eq(articles.status, "published"), shownIn(locale), sql`${articles.id} <> ${exceptId}`))
    .orderBy(desc(articles.publishedAt))
    .limit(limit)) as FeedItem[];
}

/** Every published post that can appear in the feed, with just what ranking needs (newest 400). */
export async function feedCandidates(locale: Locale, sectionId: string, categoryId?: string | null): Promise<RankCandidate[]> {
  // The same list for everyone; kept 30 s so scrolling page after page doesn't read it again.
  return memo(`feed:blog:${locale}:${sectionId}:${categoryId ?? ""}`, 30_000, () => feedCandidatesNow(locale, sectionId, categoryId));
}

async function feedCandidatesNow(locale: Locale, sectionId: string, categoryId?: string | null): Promise<RankCandidate[]> {
  const vocab = await topicVocab().catch(() => []);
  return db
    .select({
      id: articles.id,
      title: articles.title,
      excerpt: articles.excerpt,
      categorySlug: categories.slug,
      authorId: articles.authorId,
      publishedAt: articles.publishedAt,
      views: articles.views,
      reactions: reactionsOf,
      comments: commentsOf,
      saves: savesOf,
      tags: sql<string[]>`coalesce((select array_agg(tg.slug) from article_tags atg join tags tg on tg.id = atg.tag_id where atg.article_id = ${articles.id}), '{}')`,
    })
    .from(articles)
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(and(eq(articles.sectionId, sectionId), eq(articles.status, "published"), shownIn(locale), categoryId ? inCategoryTree(categoryId) : undefined))
    .orderBy(desc(articles.publishedAt))
    .limit(400)
    .then((rows) =>
      rows.map(({ tags, title, excerpt, ...r }) => {
        // Subjects and levels named in the title or summary count as topics too (lib/feed/learn.ts learns from the same).
        const found = autoTopics(excerpt ?? "", vocab, title);
        return { ...r, kind: "article" as const, topics: [r.categorySlug, ...(tags ?? []).map((t) => `#${t}`), ...found].filter((x): x is string => !!x), words: keywordsOf(title, excerpt ?? ""), levels: levelsOf(autoTopics("", vocab, title)) };
      }),
    );
}

/** Full feed cards for these ids, in the given order. */
export async function feedByIds(ids: string[]): Promise<FeedItem[]> {
  if (ids.length === 0) return [];
  const rows = (await db
    .select(cardCols)
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(inArray(articles.id, ids))) as FeedItem[];
  const by = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => by.get(id)).filter((r): r is FeedItem => !!r);
}

/**
 * What a signed-in reader has shown interest in on the blog: reactions, saves and comments count
 * towards a post's topic and writer, and those posts count as read.
 */
export async function viewerSignals(userId: string, sectionId: string): Promise<RankSignals> {
  const rows = await db.execute<{ id: string; cat: string | null; author: string | null; w: number }>(sql`
    select a.id, c.slug as cat, a.author_id as author, sum(x.w)::int as w
    from (
      select ${articleReactions.articleId} as article_id, 3 as w from ${articleReactions} where ${articleReactions.userId} = ${userId}
      union all select ${bookmarks.articleId}, 4 from ${bookmarks} where ${bookmarks.userId} = ${userId}
      union all select ${comments.articleId}, 4 from ${comments} where ${comments.userId} = ${userId} and ${comments.articleId} is not null
    ) x
    join ${articles} a on a.id = x.article_id and a.section_id = ${sectionId}
    left join ${categories} c on c.id = a.category_id
    group by a.id, c.slug, a.author_id
    limit 500`);
  const s: Required<Pick<RankSignals, "read" | "cats" | "authors">> = { read: {}, cats: {}, authors: {} };
  for (const r of rows) {
    s.read[r.id] = 1;
    if (r.cat) s.cats[r.cat] = (s.cats[r.cat] ?? 0) + r.w;
    if (r.author) s.authors[r.author] = (s.authors[r.author] ?? 0) + r.w;
  }
  return s;
}

/** Plain object for the browser (see components/blog/feed-card.tsx `FeedPost`). */
export function toFeedPost(i: FeedItem, locale: Locale) {
  return {
    id: i.id,
    slug: i.slug,
    title: i.title,
    excerpt: i.excerpt,
    coverKey: i.coverKey,
    readingMinutes: i.readingMinutes,
    publishedAt: i.publishedAt ? new Date(i.publishedAt).toISOString() : null,
    locale: i.locale,
    views: i.views,
    sectionSlug: i.sectionSlug,
    categorySlug: i.categorySlug,
    categoryName: (locale === "en" ? i.categoryNameEn : i.categoryNameBn) ?? i.categoryNameBn ?? null,
    author: i.authorId && i.authorName ? { id: i.authorId, name: i.authorName, image: i.authorImage, username: i.authorUsername } : null,
    reactions: i.reactions,
    comments: i.comments,
    saves: i.saves ?? 0,
    images: i.body !== undefined ? postImages(i.body, publicUrl(i.coverKey)) : [],
    preview: i.body !== undefined ? postPreview(i.body) : (i.excerpt ?? ""),
  };
}

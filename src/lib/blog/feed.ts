import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";

import { shownIn } from "@/lib/content/queries";
import { db } from "@/lib/db";
import { articles, categories, sections, users } from "@/lib/db/schema";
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
};

const reactionsOf = sql<number>`(select count(distinct ar.user_id)::int from article_reactions ar where ar.article_id = ${articles.id})`;
const commentsOf = sql<number>`(select count(*)::int from comments c where c.article_id = ${articles.id} and c.status = 'visible')`;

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

/** One page of the feed (offset paging; the page asks for one extra row to know if there is more). */
export async function feedPosts(opts: { locale: Locale; sectionId: string; sort: FeedSort; categoryId?: string | null; limit: number; offset?: number }): Promise<FeedItem[]> {
  const order =
    opts.sort === "popular"
      ? // engagement, gently decayed by age so last month's hit doesn't stay on top forever
        [desc(sql`(${articles.views} + 8 * ${reactionsOf} + 12 * ${commentsOf}) / power(extract(epoch from (now() - ${articles.publishedAt})) / 86400 + 2, 0.6)`), desc(articles.publishedAt)]
      : [desc(articles.publishedAt)];
  return (await db
    .select(feedCols)
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(and(eq(articles.sectionId, opts.sectionId), eq(articles.status, "published"), shownIn(opts.locale), opts.categoryId ? eq(articles.categoryId, opts.categoryId) : undefined))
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

export type Writer = { id: string; name: string; image: string | null; username: string | null; posts: number };

/** Writers with the most published posts in the section (sidebar). */
export async function activeWriters(sectionId: string, limit = 5): Promise<Writer[]> {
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
  };
}

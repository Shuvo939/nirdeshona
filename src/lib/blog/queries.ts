import { memo } from "@/lib/memo";
import "server-only";

import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { articleAuthors, articles, categories, sections, users, writerApplications } from "@/lib/db/schema";

import { BLOG_SECTION } from "./rules";

/*
 * Reads for the writing pages (/dashboard/studio/writing), the blog review pages in admin and the RSS feed.
 * Public post pages use lib/content/queries like every other article.
 */

/** The blog section and all its active categories (children included), for pickers. */
export async function blogSection() {
  return memo("blog:section", 5 * 60_000, blogSectionNow);
}

async function blogSectionNow() {
  const [section] = await db.select().from(sections).where(eq(sections.slug, BLOG_SECTION));
  if (!section) return null;
  const cats = await db
    .select({ id: categories.id, slug: categories.slug, nameBn: categories.nameBn, nameEn: categories.nameEn, parentId: categories.parentId })
    .from(categories)
    .where(and(eq(categories.sectionId, section.id), eq(categories.isActive, true)))
    .orderBy(asc(categories.sort), asc(categories.nameEn));
  return { section, categories: cats };
}

/** Role and writer flag, read fresh (the session's role may be "student" until the staff code is entered). */
export async function getWriter(userId: string) {
  const [row] = await db.select({ writerSince: users.writerSince }).from(users).where(eq(users.id, userId));
  return row ?? null;
}

export async function latestApplication(userId: string) {
  const [row] = await db.select().from(writerApplications).where(eq(writerApplications.userId, userId)).orderBy(desc(writerApplications.createdAt)).limit(1);
  return row ?? null;
}

/** A writer's own blog posts, newest change first. */
export async function myPosts(userId: string) {
  return db
    .select({
      id: articles.id,
      title: articles.title,
      slug: articles.slug,
      locale: articles.locale,
      status: articles.status,
      reviewNote: articles.reviewNote,
      submittedAt: articles.submittedAt,
      publishedAt: articles.publishedAt,
      updatedAt: articles.updatedAt,
      views: articles.views,
      categorySlug: categories.slug,
      categoryBn: categories.nameBn,
      categoryEn: categories.nameEn,
      coverKey: articles.coverKey,
      excerpt: articles.excerpt,
      readingMinutes: articles.readingMinutes,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .where(and(eq(sections.slug, BLOG_SECTION), eq(articles.authorId, userId), isNull(articles.trashedAt)))
    .orderBy(desc(articles.updatedAt))
    .limit(100);
}

/** One blog post with its section check (null if it isn't a blog post). */
export async function getBlogPost(id: string) {
  const [row] = await db
    .select({ article: articles, sectionSlug: sections.slug, categorySlug: categories.slug, authorName: users.name, authorUsername: users.username, authorEmail: users.email })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(and(eq(articles.id, id), eq(sections.slug, BLOG_SECTION), isNull(articles.trashedAt)));
  return row ?? null;
}

/* ------------------------------------------------------------------ admin */

export async function writerApplicationsAdmin(status: "pending" | "approved" | "rejected" = "pending") {
  return db
    .select({
      id: writerApplications.id,
      about: writerApplications.about,
      topics: writerApplications.topics,
      sampleUrl: writerApplications.sampleUrl,
      status: writerApplications.status,
      note: writerApplications.note,
      createdAt: writerApplications.createdAt,
      reviewedAt: writerApplications.reviewedAt,
      userId: users.id,
      name: users.name,
      email: users.email,
      username: users.username,
      writerSince: users.writerSince,
    })
    .from(writerApplications)
    .innerJoin(users, eq(users.id, writerApplications.userId))
    .where(eq(writerApplications.status, status))
    .orderBy(status === "pending" ? asc(writerApplications.createdAt) : desc(writerApplications.reviewedAt))
    .limit(100);
}

export async function pendingApplicationCount() {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(writerApplications).where(eq(writerApplications.status, "pending"));
  return r?.n ?? 0;
}

/** Blog posts for the editors: waiting ones first (oldest first), then the latest others. */
export type BlogAdminTab = "review" | "published" | "scheduled" | "draft" | "archived";
const ADMIN_PAGE = 30;
const likeText = (q: string) => `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;

/**
 * Admin → Blog posts: one status at a time, newest change first (review: oldest sent first, so
 * nobody waits longest), with search and language filters. Binned posts live in Admin → Trash.
 */
export async function blogPostsAdmin(filter: BlogAdminTab, f: { q?: string; locale?: string; page?: number } = {}) {
  const page = Math.max(1, f.page ?? 1);
  const where = [eq(sections.slug, BLOG_SECTION), eq(articles.status, filter), isNull(articles.trashedAt)];
  if (f.locale) where.push(eq(articles.locale, f.locale));
  if (f.q) where.push(or(ilike(articles.title, likeText(f.q)), ilike(articles.slug, likeText(f.q)))!);
  const rows = await db
    .select({
      total: totalRows,
      id: articles.id,
      title: articles.title,
      slug: articles.slug,
      locale: articles.locale,
      status: articles.status,
      views: articles.views,
      submittedAt: articles.submittedAt,
      publishedAt: articles.publishedAt,
      updatedAt: articles.updatedAt,
      categorySlug: categories.slug,
      categoryName: categories.nameEn,
      authorName: users.name,
      authorId: users.id,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(and(...where))
    .orderBy(filter === "review" ? asc(articles.submittedAt) : desc(articles.updatedAt))
    .limit(ADMIN_PAGE)
    .offset((page - 1) * ADMIN_PAGE);
  return paged(rows, page, ADMIN_PAGE);
}

/** How many blog posts each status holds (the tab counts). One grouped query. */
export async function blogStatusCounts(): Promise<Record<BlogAdminTab, number>> {
  const rows = await db
    .select({ status: articles.status, n: sql<number>`count(*)::int` })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .where(and(eq(sections.slug, BLOG_SECTION), isNull(articles.trashedAt)))
    .groupBy(articles.status);
  const out: Record<BlogAdminTab, number> = { review: 0, published: 0, scheduled: 0, draft: 0, archived: 0 };
  for (const r of rows) out[r.status as BlogAdminTab] = r.n;
  return out;
}

/* ------------------------------------------------------------------ authors */

export type PostAuthor = { id: string; name: string; image: string | null; username: string | null };

/** Co-authors (besides the lead author) of the given articles, in their order. */
export async function coAuthors(articleIds: string[]): Promise<Map<string, PostAuthor[]>> {
  const out = new Map<string, PostAuthor[]>();
  if (!articleIds.length) return out;
  const rows = await db
    .select({ articleId: articleAuthors.articleId, id: users.id, name: users.name, image: users.image, username: users.username })
    .from(articleAuthors)
    .innerJoin(users, eq(users.id, articleAuthors.userId))
    .where(inArray(articleAuthors.articleId, articleIds))
    .orderBy(asc(articleAuthors.sort));
  for (const { articleId, ...a } of rows) out.set(articleId, [...(out.get(articleId) ?? []), a]);
  return out;
}

/* ------------------------------------------------------------------ feed */

/** Latest published blog posts for the RSS feed (in this language first, then the other). */
export async function blogFeed(locale: string, limit = 30) {
  return db
    .select({
      id: articles.id,
      title: articles.title,
      slug: articles.slug,
      excerpt: articles.excerpt,
      locale: articles.locale,
      publishedAt: articles.publishedAt,
      updatedAt: articles.updatedAt,
      categorySlug: categories.slug,
      categoryName: locale === "en" ? categories.nameEn : categories.nameBn,
      authorName: users.name,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .leftJoin(categories, eq(categories.id, articles.categoryId))
    .leftJoin(users, eq(users.id, articles.authorId))
    .where(and(eq(sections.slug, BLOG_SECTION), eq(articles.status, "published"), eq(articles.locale, locale)))
    .orderBy(desc(articles.publishedAt))
    .limit(limit);
}

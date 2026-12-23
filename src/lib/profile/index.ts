import "server-only";

import { and, count, desc, eq, ne, or, sql } from "drizzle-orm";
import { cache } from "react";

import { writtenBy } from "@/lib/blog/sql";
import { db } from "@/lib/db";
import { articleReactions, articles, certificates, commentReactions, comments, courses, enrollments, examAttempts, levels, profiles, sections, users } from "@/lib/db/schema";

import { normalizeUsername, usernameProblem, type UsernameProblem } from "./link";

export type UsernameCheck = { ok: true } | { ok: false; reason: UsernameProblem | "taken" };

/** Shape rules plus "nobody else has it". `selfId` may keep their own name. */
export async function checkUsername(raw: string, selfId?: string): Promise<UsernameCheck> {
  const name = normalizeUsername(raw);
  const problem = usernameProblem(name);
  if (problem) return { ok: false, reason: problem };
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.username, name), selfId ? ne(users.id, selfId) : undefined))
    .limit(1);
  return row ? { ok: false, reason: "taken" } : { ok: true };
}

const UUIDISH = /^[A-Za-z0-9-]{16,64}$/;

export type PublicProfile = NonNullable<Awaited<ReturnType<typeof getPublicProfile>>>;

/** A member's public page, by username or (fallback) id. Never returns email or phone. */
export const getPublicProfile = cache(async (slug: string) => {
  const key = decodeURIComponent(slug).trim();
  const byName = normalizeUsername(key);
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      image: users.image,
      role: users.role,
      banned: users.banned,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      bio: profiles.bio,
      coverKey: profiles.coverKey,
      institution: profiles.institution,
      district: profiles.district,
      stream: profiles.groupSlug,
      accountType: profiles.accountType,
      levelBn: levels.nameBn,
      levelEn: levels.nameEn,
    })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .leftJoin(levels, eq(levels.slug, profiles.levelSlug))
    .where(UUIDISH.test(key) ? or(eq(users.id, key), eq(users.username, byName)) : eq(users.username, byName))
    .limit(1);
  return row ?? null;
});

export type ProfileStats = {
  articles: number;
  comments: number;
  reactions: number;
  exams: number;
  certificates: number;
  courses: number;
  coursesDone: number;
  views: number;
};

export async function profileStats(userId: string): Promise<ProfileStats> {
  const [a, c, ra, rc, e, cert, enr] = await Promise.all([
    db
      .select({ n: count(), views: sql<number>`coalesce(sum(${articles.views}), 0)::int` })
      .from(articles)
      .where(and(writtenBy(userId), eq(articles.status, "published"))),
    db.select({ n: count() }).from(comments).where(and(eq(comments.userId, userId), eq(comments.status, "visible"))),
    db
      .select({ n: count() })
      .from(articleReactions)
      .innerJoin(articles, eq(articles.id, articleReactions.articleId))
      .where(and(eq(articles.authorId, userId), ne(articleReactions.userId, userId))),
    db
      .select({ n: count() })
      .from(commentReactions)
      .innerJoin(comments, eq(comments.id, commentReactions.commentId))
      .where(and(eq(comments.userId, userId), ne(commentReactions.userId, userId))),
    db
      .select({ n: count() })
      .from(examAttempts)
      .where(and(eq(examAttempts.userId, userId), sql`${examAttempts.status} in ('submitted','grading','graded')`)),
    db.select({ n: count() }).from(certificates).where(eq(certificates.userId, userId)),
    db
      .select({ n: count(), done: sql<number>`count(${enrollments.completedAt})::int` })
      .from(enrollments)
      .where(eq(enrollments.userId, userId)),
  ]);
  return {
    articles: a[0]?.n ?? 0,
    views: Number(a[0]?.views ?? 0),
    comments: c[0]?.n ?? 0,
    reactions: (ra[0]?.n ?? 0) + (rc[0]?.n ?? 0),
    exams: e[0]?.n ?? 0,
    certificates: cert[0]?.n ?? 0,
    courses: enr[0]?.n ?? 0,
    coursesDone: Number(enr[0]?.done ?? 0),
  };
}

/** Recent visible comments on published articles, with where they were written. */
export async function profileComments(userId: string, limit = 6) {
  const rows = await db.execute<{
    id: string;
    body: string;
    created_at: Date;
    title: string;
    slug: string;
    locale: string;
    section: string;
    category: string | null;
  }>(sql`
    select c.id, c.body, c.created_at, a.title, a.slug, a.locale, s.slug as section, cat.slug as category
    from comments c
    join articles a on a.id = c.article_id and a.status = 'published'
    join sections s on s.id = a.section_id
    left join categories cat on cat.id = a.category_id
    where c.user_id = ${userId} and c.status = 'visible'
    order by c.created_at desc
    limit ${limit}`);
  return [...rows].map((r) => ({ ...r, created_at: new Date(r.created_at) }));
}

export async function profileCertificates(userId: string, limit = 12) {
  return db
    .select({ serial: certificates.serial, courseTitle: certificates.courseTitle, issuedAt: certificates.issuedAt, slug: courses.slug })
    .from(certificates)
    .leftJoin(courses, eq(courses.id, certificates.courseId))
    .where(eq(certificates.userId, userId))
    .orderBy(desc(certificates.issuedAt))
    .limit(limit);
}

/** Sections the member writes in, most first. */
export async function profileTopics(userId: string) {
  return db
    .select({ slug: sections.slug, nameBn: sections.nameBn, nameEn: sections.nameEn, n: count() })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .where(and(eq(articles.authorId, userId), eq(articles.status, "published")))
    .groupBy(sections.slug, sections.nameBn, sections.nameEn)
    .orderBy(desc(count()))
    .limit(6);
}

/**
 * Activity per day over the last `days` days (comments, finished exams, finished lessons,
 * published articles). Keys are YYYY-MM-DD in Asia/Dhaka.
 */
export async function profileActivity(userId: string, days = 84): Promise<Record<string, number>> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const rows = await db.execute<{ d: string; n: number }>(sql`
    select to_char(t at time zone 'Asia/Dhaka', 'YYYY-MM-DD') as d, count(*)::int as n from (
      select created_at as t from comments where user_id = ${userId} and status = 'visible' and created_at >= ${since}::timestamptz
      union all select submitted_at from exam_attempts where user_id = ${userId} and submitted_at >= ${since}::timestamptz
      union all select completed_at from lesson_progress where user_id = ${userId} and completed_at >= ${since}::timestamptz
      union all select published_at from articles where author_id = ${userId} and status = 'published' and published_at >= ${since}::timestamptz
    ) x group by 1`);
  return Object.fromEntries([...rows].map((r) => [r.d, Number(r.n)]));
}

/** Days in a row (ending today or yesterday) with any activity. */
export function currentStreak(activity: Record<string, number>, today: Date): number {
  const key = (d: Date) => new Date(d.getTime() + 6 * 3_600_000).toISOString().slice(0, 10);
  let day = new Date(today);
  if (!activity[key(day)]) day = new Date(day.getTime() - 86_400_000);
  let n = 0;
  while (activity[key(day)]) {
    n++;
    day = new Date(day.getTime() - 86_400_000);
  }
  return n;
}

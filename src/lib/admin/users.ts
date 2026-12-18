import "server-only";

import { and, asc, count, desc, eq, gt, ilike, inArray, isNull, lt, ne, or, sql, type SQL } from "drizzle-orm";

import { describeAgent } from "@/lib/account/security";
import { db } from "@/lib/db";
import { accounts, articles, auditLog, bookmarks, certificates, comments, courseLessons, courses, enrollments, examAttempts, exams, knownDevices, profiles, reports, sessions, users, userRoles, tutorProfiles } from "@/lib/db/schema";

/* Admin → Users: the list (search, filters, sort, stats, export) and one person's full picture. */

export const USER_STATUSES = ["all", "active", "new", "inactive", "staff", "blocked", "unverified", "google"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];
export const USER_SORTS = ["newest", "oldest", "last_seen", "name"] as const;
export type UserSort = (typeof USER_SORTS)[number];

const PAGE = 25;
const like = (q: string) => `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

export type UserFilter = { q?: string; role?: string; status: UserStatus; sort: UserSort; page: number };

function where(f: Omit<UserFilter, "page" | "sort">): SQL | undefined {
  const w: SQL[] = [];
  if (f.q) w.push(or(ilike(users.name, like(f.q)), ilike(users.email, like(f.q)), eq(users.id, f.q))!);
  // "member:<role>": people with that member role (grants, writer approval, a verified tutor profile).
  if (f.role === "member:teacher") w.push(sql`exists (select 1 from user_roles ur where ur.user_id = "users"."id" and ur.role = 'teacher')`);
  else if (f.role === "member:writer") w.push(sql`("users"."writer_since" is not null or exists (select 1 from user_roles ur where ur.user_id = "users"."id" and ur.role = 'writer'))`);
  else if (f.role === "member:tutor") w.push(sql`exists (select 1 from tutor_profiles tp where tp.user_id = "users"."id" and tp.status = 'verified')`);
  else if (f.role) w.push(eq(users.role, f.role as "student"));
  switch (f.status) {
    case "active":
      w.push(gt(users.lastSignInAt, daysAgo(7)));
      break;
    case "new":
      w.push(gt(users.createdAt, daysAgo(7)));
      break;
    case "inactive":
      w.push(or(isNull(users.lastSignInAt), lt(users.lastSignInAt, daysAgo(30)))!);
      break;
    case "staff":
      w.push(ne(users.role, "student"));
      break;
    case "blocked":
      w.push(eq(users.banned, true));
      break;
    case "unverified":
      w.push(eq(users.emailVerified, false));
      break;
    case "google":
      w.push(sql`exists (select 1 from accounts a where a.user_id = "users"."id" and a.provider_id = 'google')`);
      break;
  }
  return w.length ? and(...w) : undefined;
}

// Written out in full: inside a correlated sub-query, Drizzle would print bare (ambiguous) column names.
const attemptsCount = sql<number>`(select count(*)::int from exam_attempts ea where ea.user_id = "users"."id")`;
const commentsCount = sql<number>`(select count(*)::int from comments c where c.user_id = "users"."id" and c.status = 'visible')`;
const coursesCount = sql<number>`(select count(*)::int from enrollments e where e.user_id = "users"."id")`;
const providers = sql<string[]>`coalesce((select array_agg(distinct a.provider_id) from accounts a where a.user_id = "users"."id"), '{}')`;

export async function listUsers(f: UserFilter) {
  const order = f.sort === "oldest" ? [asc(users.createdAt)] : f.sort === "last_seen" ? [sql`${users.lastSignInAt} desc nulls last`] : f.sort === "name" ? [asc(users.name)] : [desc(users.createdAt)];
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      role: users.role,
      banned: users.banned,
      banExpires: users.banExpires,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      lastSignInAt: users.lastSignInAt,
      attempts: attemptsCount,
      comments: commentsCount,
      courses: coursesCount,
      providers,
    })
    .from(users)
    .where(where(f))
    .orderBy(...order)
    .limit(PAGE + 1)
    .offset((f.page - 1) * PAGE);
  return { rows: rows.slice(0, PAGE), hasNext: rows.length > PAGE };
}

/** Everyone matching the filter, for the CSV export (capped). */
export async function exportUsers(f: Omit<UserFilter, "page">) {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      banned: users.banned,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      lastSignInAt: users.lastSignInAt,
      attempts: attemptsCount,
      comments: commentsCount,
      courses: coursesCount,
      providers,
      institution: profiles.institution,
      district: profiles.district,
      level: profiles.levelSlug,
      accountType: profiles.accountType,
    })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(where(f))
    .orderBy(desc(users.createdAt))
    .limit(20000);
}

export async function userStats() {
  const n = async (w?: SQL) => (await db.select({ n: count() }).from(users).where(w))[0]?.n ?? 0;
  const [total, newWeek, newMonth, active, staff, blocked, unverified, google] = await Promise.all([
    n(),
    n(gt(users.createdAt, daysAgo(7))),
    n(gt(users.createdAt, daysAgo(30))),
    n(gt(users.lastSignInAt, daysAgo(7))),
    n(ne(users.role, "student")),
    n(eq(users.banned, true)),
    n(eq(users.emailVerified, false)),
    db
      .select({ n: sql<number>`count(distinct ${accounts.userId})::int` })
      .from(accounts)
      .where(eq(accounts.providerId, "google"))
      .then((r) => r[0]?.n ?? 0),
  ]);
  return { total, newWeek, newMonth, active, staff, blocked, unverified, google };
}

/** One person: account, profile, sign-in methods, devices, activity and what staff did to the account. */
export async function getUserDetail(id: string) {
  const [u] = await db.select().from(users).where(eq(users.id, id));
  if (!u) return null;
  const [[profile], methods, live, devices, attempts, courseRows, recentComments, counts, filed, against, history, authored] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, id)),
    db.select({ provider: accounts.providerId, createdAt: accounts.createdAt }).from(accounts).where(eq(accounts.userId, id)),
    db
      .select({ id: sessions.id, ua: sessions.userAgent, ip: sessions.ipAddress, createdAt: sessions.createdAt, updatedAt: sessions.updatedAt })
      .from(sessions)
      .where(and(eq(sessions.userId, id), gt(sessions.expiresAt, new Date())))
      .orderBy(desc(sessions.updatedAt)),
    db.select().from(knownDevices).where(eq(knownDevices.userId, id)).orderBy(desc(knownDevices.lastSeen)).limit(10),
    db
      .select({ id: examAttempts.id, title: exams.title, status: examAttempts.status, score: examAttempts.totalScore, max: examAttempts.maxScore, startedAt: examAttempts.startedAt })
      .from(examAttempts)
      .innerJoin(exams, eq(exams.id, examAttempts.examId))
      .where(eq(examAttempts.userId, id))
      .orderBy(desc(examAttempts.startedAt))
      .limit(8),
    db
      .select({ id: courses.id, title: courses.title, slug: courses.slug, enrolledAt: enrollments.enrolledAt, completedAt: enrollments.completedAt, serial: certificates.serial })
      .from(enrollments)
      .innerJoin(courses, eq(courses.id, enrollments.courseId))
      .leftJoin(certificates, and(eq(certificates.userId, enrollments.userId), eq(certificates.courseId, enrollments.courseId)))
      .where(eq(enrollments.userId, id))
      .orderBy(desc(enrollments.enrolledAt))
      .limit(10),
    db
      .select({ id: comments.id, body: comments.body, status: comments.status, createdAt: comments.createdAt, title: sql<string | null>`coalesce(${articles.title}, ${courseLessons.title})` })
      .from(comments)
      .leftJoin(articles, eq(articles.id, comments.articleId))
      .leftJoin(courseLessons, eq(courseLessons.id, comments.lessonId))
      .where(eq(comments.userId, id))
      .orderBy(desc(comments.createdAt))
      .limit(6),
    Promise.all([
      db.select({ n: count() }).from(examAttempts).where(eq(examAttempts.userId, id)),
      db
        .select({ n: sql<number>`coalesce(round(avg(case when ${examAttempts.maxScore} > 0 then ${examAttempts.totalScore} * 100.0 / ${examAttempts.maxScore} end)), 0)::int` })
        .from(examAttempts)
        .where(and(eq(examAttempts.userId, id), eq(examAttempts.status, "graded"))),
      db.select({ n: count() }).from(comments).where(eq(comments.userId, id)),
      db.select({ n: count() }).from(bookmarks).where(eq(bookmarks.userId, id)),
      db.select({ n: count() }).from(certificates).where(eq(certificates.userId, id)),
    ]).then(([a, avg, c, b, cert]) => ({ attempts: a[0]?.n ?? 0, avg: avg[0]?.n ?? 0, comments: c[0]?.n ?? 0, bookmarks: b[0]?.n ?? 0, certificates: cert[0]?.n ?? 0 })),
    db
      .select({ n: count() })
      .from(reports)
      .where(eq(reports.reporterId, id))
      .then((r) => r[0]?.n ?? 0),
    db
      .select({ n: count() })
      .from(reports)
      .where(
        or(
          and(eq(reports.targetType, "user"), eq(reports.targetId, id)),
          and(
            eq(reports.targetType, "comment"),
            inArray(
              reports.targetId,
              db
                .select({ id: sql<string>`${comments.id}::text` })
                .from(comments)
                .where(eq(comments.userId, id)),
            ),
          ),
        ),
      )
      .then((r) => r[0]?.n ?? 0),
    db
      .select({ id: auditLog.id, action: auditLog.action, meta: auditLog.meta, createdAt: auditLog.createdAt, actor: users.name })
      .from(auditLog)
      .leftJoin(users, eq(users.id, auditLog.actorId))
      .where(and(eq(auditLog.targetType, "user"), eq(auditLog.targetId, id)))
      .orderBy(desc(auditLog.createdAt))
      .limit(15),
    // What this person did as staff (if they are).
    db
      .select({ id: auditLog.id, action: auditLog.action, targetType: auditLog.targetType, createdAt: auditLog.createdAt })
      .from(auditLog)
      .where(eq(auditLog.actorId, id))
      .orderBy(desc(auditLog.createdAt))
      .limit(10),
  ]);
  return {
    user: u,
    profile: profile ?? null,
    methods,
    sessions: live.map((s) => ({ ...s, ...describeAgent(s.ua) })),
    devices,
    attempts,
    courses: courseRows,
    comments: recentComments,
    counts: { ...counts, reportsFiled: filed, reportsAgainst: against },
    history,
    staffActions: authored,
  };
}

/** Member roles shown on the user page: explicit grants (teacher, writer) and tutor when verified. */
export async function memberRolesFor(userId: string): Promise<string[]> {
  const [granted, tutor] = await Promise.all([
    db.select({ role: userRoles.role }).from(userRoles).where(eq(userRoles.userId, userId)),
    db.select({ status: tutorProfiles.status }).from(tutorProfiles).where(eq(tutorProfiles.userId, userId)),
  ]);
  const out = new Set<string>(granted.map((g) => g.role));
  if (tutor[0]?.status === "verified") out.add("tutor");
  else out.delete("tutor");
  return [...out];
}

/** People per member role, for Roles & capacities. */
export async function memberRoleCounts() {
  const [r] = await db.execute<{ teacher: number; writer: number; tutor: number }>(sql`
    select
      (select count(*)::int from user_roles where role = 'teacher') as teacher,
      (select count(*)::int from users u where u.writer_since is not null or exists (select 1 from user_roles ur where ur.user_id = u.id and ur.role = 'writer')) as writer,
      (select count(*)::int from tutor_profiles where status = 'verified') as tutor`);
  return { teacher: Number(r?.teacher ?? 0), writer: Number(r?.writer ?? 0), tutor: Number(r?.tutor ?? 0) };
}

/** People per staff level. */
export async function staffLevelCounts() {
  const rows = await db.select({ role: users.role, n: sql<number>`count(*)::int` }).from(users).groupBy(users.role);
  return Object.fromEntries(rows.map((r) => [r.role, Number(r.n)])) as Record<string, number>;
}

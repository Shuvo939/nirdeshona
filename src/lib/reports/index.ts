import "server-only";

import { and, count, desc, eq, inArray, max, min, sql, type SQL } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { articles, categories, comments, courseLessons, courses, documents, exams, forumAnswers, forumGroups, forumThreads, questions, reports, sections, messages, tuitionPosts, users } from "@/lib/db/schema";
import { canReportMessage } from "@/lib/messages";

export const REPORT_TYPES = ["article", "comment", "lesson", "course", "exam", "question", "document", "user", "thread", "answer", "tuition", "message"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];
export const REPORT_REASONS = ["spam", "abuse", "misinformation", "wrong_answer", "personal_info", "copyright", "broken", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const REPORT_STATUSES = ["open", "reviewing", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const ReportInput = z.object({
  type: z.enum(REPORT_TYPES),
  id: z.string().min(1).max(80),
  reason: z.enum(REPORT_REASONS),
  note: z.string().trim().max(1000).optional().default(""),
  path: z
    .string()
    .max(400)
    .regex(/^\/[^/]/)
    .optional(),
});

const uuid = z.string().uuid();

/** Is there something real (and reportable by this user) behind the target? */
async function targetExists(type: ReportType, id: string, reporterId: string): Promise<boolean> {
  if (type === "user") {
    if (id === reporterId) return false;
    return (await db.select({ id: users.id }).from(users).where(eq(users.id, id))).length > 0;
  }
  if (!uuid.safeParse(id).success) return false;
  switch (type) {
    case "article":
      return (await db.select({ id: articles.id }).from(articles).where(and(eq(articles.id, id), eq(articles.status, "published")))).length > 0;
    case "comment": {
      const [c] = await db.select({ userId: comments.userId, status: comments.status }).from(comments).where(eq(comments.id, id));
      return !!c && c.status === "visible" && c.userId !== reporterId;
    }
    case "lesson":
      return (await db.select({ id: courseLessons.id }).from(courseLessons).where(eq(courseLessons.id, id))).length > 0;
    case "course":
      return (await db.select({ id: courses.id }).from(courses).where(eq(courses.id, id))).length > 0;
    case "exam":
      return (await db.select({ id: exams.id }).from(exams).where(eq(exams.id, id))).length > 0;
    case "question":
      return (await db.select({ id: questions.id }).from(questions).where(eq(questions.id, id))).length > 0;
    case "document":
      return (await db.select({ id: documents.id }).from(documents).where(eq(documents.id, id))).length > 0;
    case "thread": {
      const [t] = await db.select({ a: forumThreads.authorId, s: forumThreads.status }).from(forumThreads).where(eq(forumThreads.id, id));
      return !!t && t.a !== reporterId && (t.s === "open" || t.s === "closed");
    }
    case "message":
      return canReportMessage(reporterId, id);
    case "tuition": {
      const [p] = await db.select({ a: tuitionPosts.authorId, s: tuitionPosts.status }).from(tuitionPosts).where(eq(tuitionPosts.id, id));
      return !!p && p.a !== reporterId && p.s !== "hidden";
    }
    case "answer": {
      const [a] = await db.select({ a: forumAnswers.authorId, s: forumAnswers.status }).from(forumAnswers).where(eq(forumAnswers.id, id));
      return !!a && a.a !== reporterId && a.s === "visible";
    }
  }
}

/** File (or refresh) a report. Reporting the same thing again updates the reason and reopens it. */
export async function fileReport(reporterId: string, input: z.infer<typeof ReportInput>): Promise<"ok" | "not_found" | "rate_limited"> {
  if (!(await targetExists(input.type, input.id, reporterId))) return "not_found";
  // At most 20 reports an hour per reader.
  const [{ n }] = await db
    .select({ n: count() })
    .from(reports)
    .where(and(eq(reports.reporterId, reporterId), sql`${reports.createdAt} > now() - interval '1 hour'`));
  if (n >= 20) return "rate_limited";
  const values = { reason: input.reason, note: input.note || null, path: input.path ?? null, status: "open" as const, resolution: null, handledBy: null, handledAt: null, createdAt: new Date() };
  await db
    .insert(reports)
    .values({ targetType: input.type, targetId: input.id, reporterId, ...values })
    .onConflictDoUpdate({ target: [reports.targetType, reports.targetId, reports.reporterId], set: values });
  return "ok";
}

export async function openReportTotal(): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(distinct (${reports.targetType}, ${reports.targetId}))::int` }).from(reports).where(eq(reports.status, "open"));
  return r?.n ?? 0;
}

export async function reportStatusCounts(): Promise<Record<ReportStatus, number>> {
  const rows = await db
    .select({ status: reports.status, n: sql<number>`count(distinct (${reports.targetType}, ${reports.targetId}))::int` })
    .from(reports)
    .groupBy(reports.status);
  const out = { open: 0, reviewing: 0, resolved: 0, dismissed: 0 };
  for (const r of rows) out[r.status] = r.n;
  return out;
}

export type ReportGroup = {
  type: ReportType;
  id: string;
  count: number;
  reasons: string[];
  first: Date;
  last: Date;
  title: string | null;
  excerpt: string | null;
  link: string | null;
  author: string | null;
  targetStatus: string | null;
  items: { id: string; reason: string; note: string | null; reporter: string | null; reporterEmail: string | null; createdAt: Date; resolution: string | null; handler: string | null; handledAt: Date | null }[];
};

const PAGE = 20;

/** Reports grouped by what was reported, most reported first, with a title and a link for each target. */
export async function listReportGroups(f: { status: ReportStatus; type?: ReportType; page: number }): Promise<{ rows: ReportGroup[]; hasMore: boolean }> {
  const where: SQL[] = [eq(reports.status, f.status)];
  if (f.type) where.push(eq(reports.targetType, f.type));
  const groups = await db
    .select({
      type: reports.targetType,
      id: reports.targetId,
      count: sql<number>`count(*)::int`,
      reasons: sql<string[]>`array_agg(distinct ${reports.reason})`,
      first: min(reports.createdAt),
      last: max(reports.createdAt),
      path: sql<string | null>`max(${reports.path})`,
    })
    .from(reports)
    .where(and(...where))
    .groupBy(reports.targetType, reports.targetId)
    .orderBy(desc(sql`count(*)`), desc(max(reports.createdAt)))
    .limit(PAGE + 1)
    .offset((f.page - 1) * PAGE);
  const hasMore = groups.length > PAGE;
  const page = groups.slice(0, PAGE);
  if (!page.length) return { rows: [], hasMore: false };

  const handler = db.select({ id: users.id, name: users.name }).from(users).as("handler");
  const items = await db
    .select({
      id: reports.id,
      type: reports.targetType,
      targetId: reports.targetId,
      reason: reports.reason,
      note: reports.note,
      reporter: users.name,
      reporterEmail: users.email,
      createdAt: reports.createdAt,
      resolution: reports.resolution,
      handler: handler.name,
      handledAt: reports.handledAt,
    })
    .from(reports)
    .leftJoin(users, eq(users.id, reports.reporterId))
    .leftJoin(handler, eq(handler.id, reports.handledBy))
    .where(and(eq(reports.status, f.status), inArray(reports.targetId, page.map((g) => g.id))))
    .orderBy(desc(reports.createdAt));

  const info = await describeTargets(page.map((g) => ({ type: g.type, id: g.id })));
  return {
    hasMore,
    rows: page.map((g) => {
      const d = info.get(`${g.type}:${g.id}`);
      return {
        type: g.type,
        id: g.id,
        count: g.count,
        reasons: g.reasons,
        first: g.first ?? new Date(),
        last: g.last ?? new Date(),
        title: d?.title ?? null,
        excerpt: d?.excerpt ?? null,
        link: d?.link ?? g.path,
        author: d?.author ?? null,
        targetStatus: d?.status ?? null,
        items: items
          .filter((i) => i.type === g.type && i.targetId === g.id)
          .map((i) => ({ id: i.id, reason: i.reason, note: i.note, reporter: i.reporter, reporterEmail: i.reporterEmail, createdAt: i.createdAt, resolution: i.resolution, handler: i.handler, handledAt: i.handledAt })),
      };
    }),
  };
}

type Described = { title: string | null; excerpt: string | null; link: string | null; author: string | null; status: string | null };

/** Titles, links (locale-less) and authors for a batch of targets. */
async function describeTargets(list: { type: ReportType; id: string }[]): Promise<Map<string, Described>> {
  const out = new Map<string, Described>();
  const ids = (type: ReportType) => list.filter((x) => x.type === type && (type === "user" || uuid.safeParse(x.id).success)).map((x) => x.id);

  const art = ids("article");
  if (art.length) {
    const rows = await db
      .select({ id: articles.id, title: articles.title, excerpt: articles.excerpt, slug: articles.slug, locale: articles.locale, status: articles.status, section: sections.slug, category: categories.slug, author: users.name })
      .from(articles)
      .innerJoin(sections, eq(sections.id, articles.sectionId))
      .leftJoin(categories, eq(categories.id, articles.categoryId))
      .leftJoin(users, eq(users.id, articles.authorId))
      .where(inArray(articles.id, art));
    for (const r of rows)
      out.set(`article:${r.id}`, { title: r.title, excerpt: r.excerpt, link: `/${r.locale}/${r.section}/${r.category ?? "general"}/${r.slug}`, author: r.author, status: r.status });
  }

  const com = ids("comment");
  if (com.length) {
    const rows = await db
      .select({ id: comments.id, body: comments.body, status: comments.status, author: users.name, articleId: comments.articleId, lessonId: comments.lessonId, threadId: comments.threadId, courseId: comments.courseId })
      .from(comments)
      .innerJoin(users, eq(users.id, comments.userId))
      .where(inArray(comments.id, com));
    const { commentPath } = await import("@/lib/community/comments");
    for (const r of rows) {
      const p = await commentPath({ id: r.id, articleId: r.articleId, lessonId: r.lessonId, threadId: r.threadId, courseId: r.courseId }, "bn").catch(() => null);
      out.set(`comment:${r.id}`, { title: p?.title ?? null, excerpt: r.body, link: p ? `/bn${p.path}` : null, author: r.author, status: r.status });
    }
  }

  const thr = ids("thread");
  if (thr.length) {
    const rows = await db
      .select({ id: forumThreads.id, kind: forumThreads.kind, title: forumThreads.title, body: forumThreads.body, status: forumThreads.status, author: users.name, group: forumGroups.slug })
      .from(forumThreads)
      .innerJoin(users, eq(users.id, forumThreads.authorId))
      .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId))
      .where(inArray(forumThreads.id, thr));
    for (const r of rows)
      out.set(`thread:${r.id}`, {
        title: r.title,
        excerpt: r.body.slice(0, 300),
        link: r.kind === "question" ? `/bn/community/questions/${r.id}` : r.group ? `/bn/community/groups/${r.group}/posts/${r.id}` : `/bn/community/posts/${r.id}`,
        author: r.author,
        status: r.status,
      });
  }

  const ans = ids("answer");
  if (ans.length) {
    const rows = await db
      .select({ id: forumAnswers.id, body: forumAnswers.body, status: forumAnswers.status, author: users.name, threadId: forumAnswers.threadId, title: forumThreads.title })
      .from(forumAnswers)
      .innerJoin(users, eq(users.id, forumAnswers.authorId))
      .innerJoin(forumThreads, eq(forumThreads.id, forumAnswers.threadId))
      .where(inArray(forumAnswers.id, ans));
    for (const r of rows)
      out.set(`answer:${r.id}`, { title: r.title, excerpt: r.body.slice(0, 300), link: `/bn/community/questions/${r.threadId}#answer-${r.id}`, author: r.author, status: r.status });
  }

  const tui = ids("tuition");
  if (tui.length) {
    const rows = await db
      .select({ id: tuitionPosts.id, subjects: tuitionPosts.subjects, requirements: tuitionPosts.requirements, status: tuitionPosts.status, area: tuitionPosts.area, author: users.name })
      .from(tuitionPosts)
      .innerJoin(users, eq(users.id, tuitionPosts.authorId))
      .where(inArray(tuitionPosts.id, tui));
    for (const r of rows)
      out.set(`tuition:${r.id}`, { title: `${r.subjects.join(", ")} — ${r.area}`, excerpt: r.requirements.slice(0, 300) || null, link: `/bn/tuition/${r.id}`, author: r.author, status: r.status });
  }

  const msg = ids("message");
  if (msg.length) {
    // Staff see only the reported message and who wrote it, never the rest of the conversation.
    const rows = await db
      .select({ id: messages.id, body: messages.body, senderId: messages.senderId, author: users.name })
      .from(messages)
      .innerJoin(users, eq(users.id, messages.senderId))
      .where(inArray(messages.id, msg));
    for (const r of rows) out.set(`message:${r.id}`, { title: `Private message from ${r.author}`, excerpt: r.body.slice(0, 600), link: `/bn/admin/users/${r.senderId}`, author: r.author, status: null });
  }

  const les = ids("lesson");
  if (les.length) {
    const rows = await db
      .select({ id: courseLessons.id, title: courseLessons.title, course: courses.slug })
      .from(courseLessons)
      .innerJoin(courses, eq(courses.id, courseLessons.courseId))
      .where(inArray(courseLessons.id, les));
    for (const r of rows) out.set(`lesson:${r.id}`, { title: r.title, excerpt: null, link: `/bn/courses/${r.course}/learn/${r.id}`, author: null, status: null });
  }

  const cou = ids("course");
  if (cou.length) {
    const rows = await db.select({ id: courses.id, title: courses.title, slug: courses.slug, status: courses.status }).from(courses).where(inArray(courses.id, cou));
    for (const r of rows) out.set(`course:${r.id}`, { title: r.title, excerpt: null, link: `/bn/courses/${r.slug}`, author: null, status: r.status });
  }

  const ex = ids("exam");
  if (ex.length) {
    const rows = await db.select({ id: exams.id, title: exams.title, slug: exams.slug, status: exams.status }).from(exams).where(inArray(exams.id, ex));
    for (const r of rows) out.set(`exam:${r.id}`, { title: r.title, excerpt: null, link: `/bn/exams/${r.slug}`, author: null, status: r.status });
  }

  const q = ids("question");
  if (q.length) {
    const rows = await db.select({ id: questions.id, stem: questions.stem, status: questions.status }).from(questions).where(inArray(questions.id, q));
    for (const r of rows) out.set(`question:${r.id}`, { title: null, excerpt: r.stem, link: null, author: null, status: r.status });
  }

  const doc = ids("document");
  if (doc.length) {
    const rows = await db.select({ id: documents.id, title: documents.titleBn, slug: documents.slug }).from(documents).where(inArray(documents.id, doc));
    for (const r of rows) out.set(`document:${r.id}`, { title: r.title, excerpt: null, link: null, author: null, status: null });
  }

  const us = ids("user");
  if (us.length) {
    const rows = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(inArray(users.id, us));
    for (const r of rows) out.set(`user:${r.id}`, { title: r.name, excerpt: r.email, link: null, author: null, status: null });
  }
  return out;
}

/** Move every report on the given targets to a new status (with what was done, when resolving). */
export async function setReportsStatus(targets: { type: ReportType; id: string }[], from: ReportStatus, to: ReportStatus, by: string, resolution: string | null) {
  for (const t of targets) {
    await db
      .update(reports)
      .set({ status: to, resolution: to === "open" ? null : resolution, handledBy: to === "open" ? null : by, handledAt: to === "open" ? null : new Date() })
      .where(and(eq(reports.targetType, t.type), eq(reports.targetId, t.id), eq(reports.status, from)));
  }
}

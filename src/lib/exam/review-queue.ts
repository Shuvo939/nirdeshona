import "server-only";

import { and, asc, count, desc, eq, inArray, isNull, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { chapters, levels, questionAiMeta, questionOptions, questions, questionSources, subjects } from "@/lib/db/schema";
import { subtreeIds } from "@/lib/syllabus";

/*
 * The question review queue (docs/QUESTION_BANK.md, P4): questions waiting for a person — the AI factory's
 * ai_checked / review ones and teachers' drafts sent to review — with the verifier's notes beside each.
 */

export const QUEUE_STATUSES = ["ai_checked", "review"] as const;
export const VERDICTS = ["agree", "unsure", "disagree", "skipped", "none"] as const;
export const SOURCE_KINDS = ["ai", "past_paper", "book", "teacher"] as const;
export const PER_PAGE = 20;

export type QueueFilter = {
  status?: (typeof QUEUE_STATUSES)[number];
  verdict?: (typeof VERDICTS)[number];
  source?: (typeof SOURCE_KINDS)[number];
  subjectId?: string;
  chapterId?: string;
  /** Only questions from this past-paper import (its check page). */
  importId?: string;
  page: number;
};

async function whereOf(f: Omit<QueueFilter, "page" | "verdict">): Promise<SQL[]> {
  const where: SQL[] = [isNull(questions.parentId), inArray(questions.status, f.status ? [f.status] : [...QUEUE_STATUSES])];
  if (f.subjectId) where.push(eq(questions.subjectId, f.subjectId));
  if (f.chapterId) where.push(inArray(questions.chapterId, await subtreeIds([f.chapterId])));
  if (f.importId) where.push(sql`exists (select 1 from ${questionSources} s where s.question_id = ${questions.id} and s.import_id = ${f.importId}::uuid)`);
  if (f.source) where.push(sql`exists (select 1 from ${questionSources} s where s.question_id = ${questions.id} and s.kind = ${f.source})`);
  return where;
}

/** One page of the queue, oldest first (the order they were made), with options and the factory's notes. */
export async function reviewQueue(f: QueueFilter) {
  const where = await whereOf(f);
  if (f.verdict) where.push(eq(questionAiMeta.verdict, f.verdict));
  const rows = await db
    .select({
      total: totalRows,
      id: questions.id,
      type: questions.type,
      stem: questions.stem,
      explanation: questions.explanation,
      difficulty: questions.difficulty,
      language: questions.language,
      status: questions.status,
      updatedAt: questions.updatedAt,
      level: levels.nameEn,
      subject: subjects.nameEn,
      chapter: chapters.nameBn,
      verdict: questionAiMeta.verdict,
      confidence: questionAiMeta.confidence,
      notes: questionAiMeta.notes,
      provider: questionAiMeta.provider,
      model: questionAiMeta.model,
      verifierModel: questionAiMeta.verifierModel,
      checks: questionAiMeta.checks,
      reports: sql<number>`(select count(*)::int from reports r where r.target_type = 'question' and r.target_id = ${questions.id}::text and r.status in ('open', 'reviewing'))`,
      parts: sql<number>`(select count(*)::int from ${questions} p where p.parent_id = ${questions.id})`,
      // Page of the past paper it was imported from (side-by-side check).
      paperPage: sql<number | null>`(select s.page from ${questionSources} s where s.question_id = ${questions.id} and s.import_id is not null limit 1)`,
    })
    .from(questions)
    .leftJoin(questionAiMeta, eq(questionAiMeta.questionId, questions.id))
    .leftJoin(levels, eq(levels.id, questions.levelId))
    .leftJoin(subjects, eq(subjects.id, questions.subjectId))
    .leftJoin(chapters, eq(chapters.id, questions.chapterId))
    .where(and(...where))
    // Disagreements first (they need the most care), then the rest in the order they were made.
    .orderBy(...(f.importId ? [sql`(select s.page from ${questionSources} s where s.question_id = ${questions.id} and s.import_id is not null limit 1)`, asc(questions.sort), asc(questions.createdAt)] : [sql`case ${questionAiMeta.verdict} when 'disagree' then 0 when 'unsure' then 1 when 'none' then 2 else 3 end`, asc(questions.createdAt)]))
    .limit(PER_PAGE)
    .offset((f.page - 1) * PER_PAGE);
  const ids = rows.map((r) => r.id);
  const [opts, srcs] = ids.length
    ? await Promise.all([
        db.select({ questionId: questionOptions.questionId, text: questionOptions.text, isCorrect: questionOptions.isCorrect, matchKey: questionOptions.matchKey }).from(questionOptions).where(inArray(questionOptions.questionId, ids)).orderBy(asc(questionOptions.sort)),
        db.select({ questionId: questionSources.questionId, kind: questionSources.kind, authority: questionSources.authority, exam: questionSources.exam, year: questionSources.year, verifiedAt: questionSources.verifiedAt }).from(questionSources).where(inArray(questionSources.questionId, ids)).orderBy(desc(questionSources.createdAt)),
      ])
    : [[], []];
  return {
    rows: rows.map((r) => ({
      ...r,
      options: opts.filter((o) => o.questionId === r.id),
      sources: srcs.filter((s) => s.questionId === r.id).map((s) => (s.kind === "ai" ? "AI" : [s.kind.replace("_", " "), s.exam, s.authority, s.year, s.verifiedAt ? "verified" : null].filter(Boolean).join(" · "))),
    })),
    pages: paged(rows, f.page, PER_PAGE).pages,
  };
}
export type QueueRow = Awaited<ReturnType<typeof reviewQueue>>["rows"][number];

/** How many wait per verifier verdict under the other filters (the filter chips). "manual" = no AI meta. */
export async function queueCounts(f: Omit<QueueFilter, "page" | "verdict">) {
  const rows = await db
    .select({ verdict: questionAiMeta.verdict, n: count() })
    .from(questions)
    .leftJoin(questionAiMeta, eq(questionAiMeta.questionId, questions.id))
    .where(and(...(await whereOf(f))))
    .groupBy(questionAiMeta.verdict);
  const by = Object.fromEntries(rows.map((r) => [r.verdict ?? "manual", r.n])) as Record<string, number>;
  return { total: rows.reduce((s, r) => s + r.n, 0), by };
}

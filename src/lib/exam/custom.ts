import "server-only";

import { and, count, eq, gt, inArray, isNull, notInArray, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { examQuestions, exams, levels, questions, subjects } from "@/lib/db/schema";

import { ExamError, startAttempt } from "./service";

/*
 * "Build your own quiz": a private practice exam drawn at random from the active question bank.
 * Only rule-graded question types are used (instant results), and questions that belong to a live
 * exam are never drawn, so a custom quiz can't leak a live paper.
 */

export const CUSTOM_TYPES = ["mcq_single", "mcq_multi", "true_false", "fill_blank", "numeric"] as const;
export const CUSTOM_SIZES = [10, 20, 30, 50] as const;
const DAILY_LIMIT = 30;

export type CustomQuizInput = { levelId?: string | null; subjectId?: string | null; count: number; secondsPerQuestion: number; locale: "bn" | "en" };

/** Levels and subjects with how many usable questions each has (for the builder form). */
export async function customQuizOptions(locale: "bn" | "en") {
  const liveIds = db
    .select({ id: examQuestions.questionId })
    .from(examQuestions)
    .innerJoin(exams, eq(exams.id, examQuestions.examId))
    .where(and(eq(exams.mode, "live"), inArray(exams.status, ["draft", "scheduled", "open"])));
  const rows = await db
    .select({ levelId: levels.id, levelBn: levels.nameBn, levelEn: levels.nameEn, levelSort: levels.sort, subjectId: subjects.id, subjectBn: subjects.nameBn, subjectEn: subjects.nameEn, n: count() })
    .from(questions)
    .innerJoin(levels, eq(levels.id, questions.levelId))
    .innerJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(
      and(
        eq(questions.status, "active"),
        isNull(questions.parentId),
        inArray(questions.type, [...CUSTOM_TYPES]),
        eq(questions.language, locale),
        notInArray(questions.id, liveIds),
      ),
    )
    .groupBy(levels.id, levels.nameBn, levels.nameEn, levels.sort, subjects.id, subjects.nameBn, subjects.nameEn)
    .orderBy(levels.sort);
  return rows;
}

export async function createCustomQuiz(userId: string, input: CustomQuizInput) {
  const since = new Date(Date.now() - 86_400_000);
  const [{ n: today }] = await db.select({ n: count() }).from(exams).where(and(eq(exams.custom, true), eq(exams.createdBy, userId), gt(exams.createdAt, since)));
  if (today >= DAILY_LIMIT) throw new ExamError("max_attempts", "daily custom quiz limit");

  const liveIds = db
    .select({ id: examQuestions.questionId })
    .from(examQuestions)
    .innerJoin(exams, eq(exams.id, examQuestions.examId))
    .where(and(eq(exams.mode, "live"), inArray(exams.status, ["draft", "scheduled", "open"])));

  const picked = await db
    .select({ id: questions.id })
    .from(questions)
    .where(
      and(
        eq(questions.status, "active"),
        isNull(questions.parentId),
        inArray(questions.type, [...CUSTOM_TYPES]),
        eq(questions.language, input.locale),
        input.levelId ? eq(questions.levelId, input.levelId) : undefined,
        input.subjectId ? eq(questions.subjectId, input.subjectId) : undefined,
        notInArray(questions.id, liveIds),
      ),
    )
    .orderBy(sql`random()`)
    .limit(input.count);
  if (picked.length < 5) throw new ExamError("invalid", "not enough questions");

  const [subject] = input.subjectId ? await db.select({ bn: subjects.nameBn, en: subjects.nameEn }).from(subjects).where(eq(subjects.id, input.subjectId)) : [];
  const bn = input.locale === "bn";
  const label = subject ? (bn ? subject.bn : subject.en) : bn ? "মিশ্র" : "Mixed";
  const minutes = Math.max(1, Math.ceil((picked.length * input.secondsPerQuestion) / 60));

  const [exam] = await db
    .insert(exams)
    .values({
      slug: `custom-${crypto.randomUUID()}`,
      title: bn ? `নিজের কুইজ: ${label}` : `My quiz: ${label}`,
      description: bn ? `${picked.length}টি এলোমেলো প্রশ্ন` : `${picked.length} random questions`,
      locale: input.locale,
      mode: "practice",
      status: "open",
      custom: true,
      levelId: input.levelId ?? null,
      subjectId: input.subjectId ?? null,
      durationMinutes: minutes,
      shuffleQuestions: false,
      shuffleOptions: true,
      maxAttempts: 1,
      createdBy: userId,
    })
    .returning();
  await db.insert(examQuestions).values(picked.map((q, sort) => ({ examId: exam.id, questionId: q.id, sort })));
  return startAttempt(exam.id, userId);
}

import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import { answerKeys, attemptAnswers, examAttempts, exams, questionBookmarks, questionOptions, questions, rubrics, type AnswerResponse } from "@/lib/db/schema";

/*
 * What the exam page may show. While an attempt is running, correct answers and
 * explanations are never sent to the browser.
 */

export type ViewQuestion = {
  id: string;
  type: string;
  stem: string;
  marks: number;
  partLabel: string | null;
  parentId: string | null;
  parentStem: string | null;
  options: { id: string; text: string; isCorrect?: boolean; matchKey?: string | null }[];
  /** Matching questions: the right-hand answers, shuffled (the pairing itself is never sent). */
  choices?: string[];
  response: AnswerResponse | null;
  timeSpentMs: number;
  flagged: boolean;
  topic: string | null;
  // Only after submission:
  score?: number | null;
  status?: string;
  feedback?: string | null;
  explanation?: string | null;
  correctText?: string | null;
  saved?: boolean;
};

export async function getAttemptView(attemptId: string, userId: string) {
  const [row] = await db
    .select({ attempt: examAttempts, exam: exams })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(and(eq(examAttempts.id, attemptId), eq(examAttempts.userId, userId)));
  if (!row) return null;
  const { attempt, exam } = row;
  const finished = attempt.status !== "in_progress";

  const ids = attempt.layout.questions;
  const qs = ids.length ? await db.select().from(questions).where(inArray(questions.id, ids)) : [];
  const parentIds = [...new Set(qs.map((q) => q.parentId).filter((x): x is string => !!x))];
  const parents = parentIds.length ? await db.select({ id: questions.id, stem: questions.stem }).from(questions).where(inArray(questions.id, parentIds)) : [];
  const opts = ids.length ? await db.select().from(questionOptions).where(inArray(questionOptions.questionId, ids)) : [];
  const answers = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId));
  // After submission: the accepted answer / model answer and the student's saved questions.
  const keys = finished && ids.length ? await db.select().from(answerKeys).where(inArray(answerKeys.questionId, ids)) : [];
  const models =
    finished && ids.length
      ? await db.select({ questionId: rubrics.questionId, modelAnswer: rubrics.modelAnswer, version: rubrics.version }).from(rubrics).where(inArray(rubrics.questionId, ids)).orderBy(desc(rubrics.version))
      : [];
  const saved = finished && ids.length ? await db.select({ q: questionBookmarks.questionId }).from(questionBookmarks).where(and(eq(questionBookmarks.userId, userId), inArray(questionBookmarks.questionId, ids))) : [];

  const view: ViewQuestion[] = ids
    .map((id) => {
      const q = qs.find((x) => x.id === id);
      if (!q) return null;
      const a = answers.find((x) => x.questionId === id);
      const order = attempt.layout.options[id] ?? [];
      const options = order
        .map((oid) => opts.find((o) => o.id === oid))
        .filter((o): o is (typeof opts)[number] => !!o)
        .map((o) => ({ id: o.id, text: o.text, ...(finished ? { isCorrect: o.isCorrect, matchKey: o.matchKey } : {}) }));
      const choices =
        q.type === "matching"
          ? [...new Set(opts.filter((o) => o.questionId === q.id && o.matchKey).map((o) => o.matchKey!))].sort((a, b) => hash(a + attempt.id) - hash(b + attempt.id))
          : undefined;
      const v: ViewQuestion = {
        id: q.id,
        type: q.type,
        stem: q.stem,
        marks: a?.maxScore ?? q.marks,
        partLabel: q.partLabel,
        parentId: q.parentId,
        parentStem: parents.find((p) => p.id === q.parentId)?.stem ?? null,
        options,
        choices,
        response: a?.response ?? null,
        timeSpentMs: a?.timeSpentMs ?? 0,
        flagged: a?.flagged ?? false,
        topic: q.topic,
      };
      if (finished) {
        const k = keys.find((x) => x.questionId === id);
        const correctText = k ? (k.numericValue != null ? String(k.numericValue) : (k.accepted?.[0] ?? null)) : (models.find((m) => m.questionId === id)?.modelAnswer || null);
        Object.assign(v, { score: a?.score ?? null, status: a?.status, feedback: a?.feedback, explanation: q.explanation, correctText, saved: saved.some((x) => x.q === id) });
      }
      return v;
    })
    .filter((x): x is ViewQuestion => !!x);

  const running = attempt.status === "in_progress" && attempt.expiresAt.getTime() > Date.now();
  const resultsHidden = !running && !!exam.resultPublishAt && exam.resultPublishAt.getTime() > Date.now();
  // Hidden results: send no scores, keys or feedback at all.
  const safe: ViewQuestion[] = resultsHidden
    ? view.map((q) => ({ ...q, options: q.options.map(({ id, text }) => ({ id, text })), score: null, feedback: null, explanation: null, correctText: null }))
    : view;
  const negative = qs.some((q) => Number(q.negativeMarks) > 0);
  return { attempt, exam, questions: safe, running, resultsHidden, negative, serverNow: new Date().toISOString() };
}

export async function listMyAttempts(userId: string) {
  return db
    .select({ attempt: examAttempts, title: exams.title, slug: exams.slug, resultPublishAt: exams.resultPublishAt })
    .from(examAttempts)
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(eq(examAttempts.userId, userId))
    .orderBy(desc(examAttempts.startedAt))
    .limit(50);
}

export async function findOpenAttempt(examId: string, userId: string) {
  const [a] = await db
    .select({ id: examAttempts.id, expiresAt: examAttempts.expiresAt })
    .from(examAttempts)
    .where(and(eq(examAttempts.examId, examId), eq(examAttempts.userId, userId), eq(examAttempts.status, "in_progress")))
    .limit(1);
  return a && a.expiresAt.getTime() > Date.now() ? a : null;
}

/** Small stable hash so each attempt sees the matching choices in its own fixed order. */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

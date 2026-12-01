import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import { attemptAnswers, examAttempts, exams, questionOptions, questions, type AnswerResponse } from "@/lib/db/schema";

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
  options: { id: string; text: string; isCorrect?: boolean }[];
  response: AnswerResponse | null;
  // Only after submission:
  score?: number | null;
  status?: string;
  feedback?: string | null;
  explanation?: string | null;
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

  const view: ViewQuestion[] = ids
    .map((id) => {
      const q = qs.find((x) => x.id === id);
      if (!q) return null;
      const a = answers.find((x) => x.questionId === id);
      const order = attempt.layout.options[id] ?? [];
      const options = order
        .map((oid) => opts.find((o) => o.id === oid))
        .filter((o): o is (typeof opts)[number] => !!o)
        .map((o) => ({ id: o.id, text: o.text, ...(finished ? { isCorrect: o.isCorrect } : {}) }));
      const v: ViewQuestion = {
        id: q.id,
        type: q.type,
        stem: q.stem,
        marks: a?.maxScore ?? q.marks,
        partLabel: q.partLabel,
        parentId: q.parentId,
        parentStem: parents.find((p) => p.id === q.parentId)?.stem ?? null,
        options,
        response: a?.response ?? null,
      };
      if (finished) Object.assign(v, { score: a?.score ?? null, status: a?.status, feedback: a?.feedback, explanation: q.explanation });
      return v;
    })
    .filter((x): x is ViewQuestion => !!x);

  const running = attempt.status === "in_progress" && attempt.expiresAt.getTime() > Date.now();
  return { attempt, exam, questions: view, running, serverNow: new Date().toISOString() };
}

export async function listMyAttempts(userId: string) {
  return db
    .select({ attempt: examAttempts, title: exams.title, slug: exams.slug })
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

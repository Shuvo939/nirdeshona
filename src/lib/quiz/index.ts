import "server-only";

import { eq, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import { answerKeys, exams, questionOptions, questions } from "@/lib/db/schema";
import { marksOf } from "@/lib/exam/alike";
import { getPaper } from "@/lib/exam/paper";
import { gradeByRules } from "@/lib/grading/rules";

import { QUIZ_TYPES, quizRefs, type QuizPayload, type QuizResult, type QuizType } from "./syntax";

/*
 * Embedded quizzes: the objective questions of a practice exam that guests may take, answered
 * in an article or an iframe and checked by rules on the server. Nothing is stored (no attempt,
 * no cookie), so they cost one cached paper read to show and one small query to check.
 * Correct answers reach the browser only in the check response.
 */

type ExamRow = typeof exams.$inferSelect;

export const canEmbed = (e: Pick<ExamRow, "mode" | "guestAccess" | "custom" | "status">) =>
  e.mode === "practice" && e.guestAccess && !e.custom && e.status === "open";

const isQuizType = (t: string): t is QuizType => (QUIZ_TYPES as readonly string[]).includes(t);

/** The quiz of one exam (no correct answers), or null when it can't be embedded. */
export async function quizPayload(examId: string): Promise<{ quiz: QuizPayload; stems: Record<string, string> } | null> {
  const paper = await getPaper(examId);
  if (!paper || !canEmbed(paper.exam)) return null;
  const stems: Record<string, string> = {};
  const qs = paper.top
    .filter((t) => isQuizType(t.type))
    .map((t) => {
      const q = paper.questions.get(t.id);
      if (q) stems[t.id] = q.stem;
      return { id: t.id, type: t.type as QuizType, marks: t.override ?? t.marks, options: (paper.options.get(t.id) ?? []).map((o) => ({ id: o.id, text: o.text })) };
    })
    .filter((q) => stems[q.id] !== undefined && q.options.length >= 2);
  if (qs.length === 0) return null;
  const e = paper.exam;
  const marks = marksOf(qs.map((q) => paper.sketches.get(q.id)));
  return {
    quiz: { examId: e.id, slug: e.slug, title: e.title, locale: e.locale, drawCount: e.drawCount, shuffleOptions: e.shuffleOptions, questions: qs.map((q, i) => ({ ...q, ...marks[i] })) },
    stems,
  };
}

export async function quizBySlug(slug: string) {
  const [row] = await db.select({ id: exams.id }).from(exams).where(eq(exams.slug, slug));
  return row ? quizPayload(row.id) : null;
}

/** Every `::quiz[slug]` in a Markdown text that can be shown, keyed by slug. */
export async function quizzesFor(markdown: string) {
  const refs = quizRefs(markdown);
  if (refs.length === 0) return {};
  const rows = await db.select({ id: exams.id, slug: exams.slug }).from(exams).where(inArray(exams.slug, refs));
  const out: Record<string, NonNullable<Awaited<ReturnType<typeof quizPayload>>>> = {};
  await Promise.all(
    rows.map(async (r) => {
      const p = await quizPayload(r.id).catch(() => null);
      if (p) out[r.slug] = p;
    }),
  );
  return out;
}

/**
 * Check one round. `answers` holds every question the reader was shown (unanswered = []).
 * Marks follow the exam: its own wrong-answer penalty (BCS) wins over each question's.
 */
export async function checkQuiz(examId: string, answers: Record<string, string[]>): Promise<QuizResult | null> {
  const paper = await getPaper(examId);
  if (!paper || !canEmbed(paper.exam)) return null;
  const top = new Map(paper.top.filter((t) => isQuizType(t.type)).map((t) => [t.id, t]));
  const ids = Object.keys(answers).filter((id) => top.has(id));
  if (ids.length === 0) return { score: 0, max: 0, items: [] };

  const [opts, extra, keys] = await Promise.all([
    db
      .select({ id: questionOptions.id, questionId: questionOptions.questionId, isCorrect: questionOptions.isCorrect, matchKey: questionOptions.matchKey })
      .from(questionOptions)
      .where(inArray(questionOptions.questionId, ids)),
    db.select({ id: questions.id, explanation: questions.explanation }).from(questions).where(inArray(questions.id, ids)),
    db.select().from(answerKeys).where(inArray(answerKeys.questionId, ids)),
  ]);
  const keyOf = new Map(keys.map((k) => [k.questionId, k]));
  const explain = new Map(extra.map((x) => [x.id, x.explanation]));
  const penaltyFor = (qid: string) => paper.exam.negativePerWrong ?? paper.questions.get(qid)?.negativeMarks ?? 0;

  let score = 0;
  let max = 0;
  const items = ids.map((id) => {
    const t = top.get(id)!;
    const marks = t.override ?? t.marks;
    const options = opts.filter((o) => o.questionId === id);
    const valid = new Set(options.map((o) => o.id));
    const chosen = [...new Set(answers[id])].filter((o) => valid.has(o));
    const r = gradeByRules({ type: t.type, marks, negativeMarks: penaltyFor(id), options, key: keyOf.get(id) ?? null }, { optionIds: chosen });
    score += r.score;
    max += marks;
    return {
      id,
      correct: !!r.correct,
      answered: chosen.length > 0,
      score: r.score,
      correctIds: options.filter((o) => o.isCorrect).map((o) => o.id),
      explanation: explain.get(id) ?? null,
    };
  });
  return { score: Math.round(score * 100) / 100, max, items };
}

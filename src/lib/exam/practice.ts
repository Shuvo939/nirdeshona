import "server-only";

import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";

import { formatNumber } from "@/lib/i18n/config";
import { db } from "@/lib/db";
import { answerKeys, questionOptions, questions, type AnswerResponse } from "@/lib/db/schema";
import { gradeByRules } from "@/lib/grading/rules";
import { questionsLike } from "@/lib/meaning/questions";

import { verifiedPastPapers } from "./bank";
import { boardLabel } from "./boards";
import { liveIds, pickQuestions } from "./custom";
import { CUSTOM_TYPES, type PracticeRequest } from "./custom-input";

/*
 * Practice mode: the same question picker as "build your own quiz", but nothing is stored — no
 * exam, no attempt, no answers, no history. The browser gets questions and options without
 * correctness; each answer is checked here, one question at a time, by the grading rules, and only
 * then are the right answer and explanation sent. Questions of a live exam are never served or
 * checked, so practice can't be used to read a live paper.
 */

export type PracticeQuestion = { id: string; type: string; stem: string; marks: number; language?: string; options: { id: string; text: string }[]; pastPaper?: string | null };

export type PracticeCheck = {
  correct: boolean;
  /** Score in marks, negative marking included (as the exam would count it). */
  score: number;
  marks: number;
  correctOptionIds: string[];
  /** Expected answer for typed questions (first accepted form, or the number). */
  expected: string | null;
  explanation: string | null;
};

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** "এইচএসসি · ঢাকা বোর্ড · ২০২৩" for a verified past-paper question. */
export function pastPaperLabel(p: { authority: string | null; exam: string | null; year: number | null } | undefined, locale: "bn" | "en"): string | null {
  return p ? [p.exam, boardLabel(p.authority, locale), p.year ? formatNumber(p.year, locale) : null].filter(Boolean).join(" · ") || null : null;
}

export async function drawPractice(userId: string, input: PracticeRequest): Promise<PracticeQuestion[]> {
  // "More like this one": the nearest questions, and the chapter's own where the bank has too few of them.
  const near = input.like ? await pickQuestions(userId, { ...input, chapterIds: [], levelId: null, source: "all", among: await questionsLike(input.like, 40) }) : [];
  const rest = near.length < input.count ? await pickQuestions(userId, { ...input, count: input.count - near.length, not: input.like ? [input.like, ...near.map((q) => q.id)] : undefined }) : [];
  const picked = [...near, ...rest];
  if (!picked.length) return [];
  const ids = picked.map((p) => p.id);
  const [papers, qs, opts] = await Promise.all([
    verifiedPastPapers(ids),
    db.select({ id: questions.id, type: questions.type, stem: questions.stem, marks: questions.marks, language: questions.language }).from(questions).where(inArray(questions.id, ids)),
    db
      .select({ id: questionOptions.id, questionId: questionOptions.questionId, text: questionOptions.text })
      .from(questionOptions)
      .where(inArray(questionOptions.questionId, ids))
      .orderBy(asc(questionOptions.sort)),
  ]);
  const byQ = new Map<string, { id: string; text: string }[]>();
  for (const o of opts) byQ.set(o.questionId, [...(byQ.get(o.questionId) ?? []), { id: o.id, text: o.text }]);
  const byId = new Map(qs.map((q) => [q.id, q]));
  return ids
    .map((id) => byId.get(id))
    .filter((q) => !!q)
    .map((q) => {
      const options = byQ.get(q.id) ?? [];
      // True/false keeps its order; everything else follows the shuffle choice.
      return { id: q.id, type: q.type, stem: q.stem, marks: Number(q.marks), language: q.language, options: input.shuffleOptions && q.type !== "true_false" ? shuffled(options) : options, pastPaper: pastPaperLabel(papers.get(q.id), input.locale) };
    });
}

/** Grades one practice answer by the rules. Null when the question can't be practised. */
export async function checkPractice(questionId: string, response: AnswerResponse | null): Promise<PracticeCheck | null> {
  const [q] = await db
    .select({ id: questions.id, type: questions.type, marks: questions.marks, negativeMarks: questions.negativeMarks, explanation: questions.explanation })
    .from(questions)
    .where(
      and(
        eq(questions.id, questionId),
        eq(questions.status, "active"),
        isNull(questions.parentId),
        inArray(questions.type, [...CUSTOM_TYPES]),
        isNull(questions.display),
        sql`${questions.stem} not like '%[[%'`,
        sql`${questions.id} not in ${liveIds}`,
      ),
    );
  if (!q) return null;
  const [opts, [key]] = await Promise.all([
    db.select({ id: questionOptions.id, isCorrect: questionOptions.isCorrect, matchKey: questionOptions.matchKey }).from(questionOptions).where(eq(questionOptions.questionId, q.id)),
    db.select().from(answerKeys).where(eq(answerKeys.questionId, q.id)),
  ]);
  const marks = Number(q.marks);
  const result = gradeByRules(
    {
      type: q.type,
      marks,
      negativeMarks: Number(q.negativeMarks),
      options: opts,
      key: key
        ? {
            accepted: key.accepted,
            patterns: key.patterns,
            numericValue: key.numericValue,
            tolerance: Number(key.tolerance),
            caseSensitive: key.caseSensitive,
            ignorePunctuation: key.ignorePunctuation,
            gapMarks: key.gapMarks,
            partialCredit: key.partialCredit,
          }
        : null,
    },
    response,
  );
  const expected = key ? (key.accepted[0] ?? (key.numericValue !== null ? String(key.numericValue) : null)) : null;
  return {
    correct: result.correct ?? result.score >= marks,
    score: result.score,
    marks,
    correctOptionIds: opts.filter((o) => o.isCorrect).map((o) => o.id),
    expected: q.type === "fill_blank" || q.type === "numeric" ? expected : null,
    explanation: q.explanation,
  };
}

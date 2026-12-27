import type { AnswerResponse } from "@/lib/db/schema";
import { isStimulus } from "@/lib/grading/criteria";
import { gradeByRules, type RuleQuestion } from "@/lib/grading/rules";

/*
 * Grading of a submitted attempt, in memory: rules mark objective answers; answers the rules can't
 * decide go to AI (when allowed and configured) or to a teacher. Pure, so the submit path can grade
 * a whole batch of attempts and write the results in one statement per attempt.
 */

export type GradeItem = {
  questionId: string;
  response: AnswerResponse | null;
  maxScore: number;
  question: { type: string; evaluation: string; negativeMarks: number };
  options: RuleQuestion["options"];
  key: RuleQuestion["key"];
};

export type GradedRow = {
  questionId: string;
  /** "waiting": for the AI, once somebody pays for it (lib/exam/payer.ts). */
  status: "graded" | "needs_review" | "unanswered" | "pending" | "waiting";
  score: number | null;
  gradedBy: "rule" | null;
};

export function gradeAttempt(items: GradeItem[], aiReady: boolean) {
  let objective = 0;
  const rows: GradedRow[] = items.map((it) => {
    if (isEmpty(it.response)) return { questionId: it.questionId, status: "unanswered", score: 0, gradedBy: "rule" };
    const result = gradeByRules(
      { type: it.question.type, marks: it.maxScore, negativeMarks: it.question.negativeMarks, options: it.options, key: it.key },
      it.response,
    );
    if (result.decided && it.question.evaluation !== "ai") {
      objective += result.score;
      return { questionId: it.questionId, status: "graded", score: result.score, gradedBy: "rule" };
    }
    // Rules couldn't decide and AI isn't allowed (or not configured) → a teacher marks it. No mark until then: never a zero.
    if (it.question.evaluation === "manual" || it.question.evaluation === "rule" || isStimulus(it.question.type) || !aiReady) {
      return { questionId: it.questionId, status: "needs_review", score: null, gradedBy: null };
    }
    return { questionId: it.questionId, status: "pending", score: null, gradedBy: null };
  });
  const pending = rows.filter((r) => r.status === "pending").map((r) => r.questionId);
  /** Some answer has no mark yet (the AI's turn or a teacher's): the result isn't final. */
  const unmarked = rows.some((r) => r.score === null);
  return { rows, objective, total: Math.max(0, objective), pending, unmarked };
}

/** No answer given: nothing selected, typed or paired. */
export function isEmpty(r: AnswerResponse | null | undefined): boolean {
  if (!r) return true;
  if ("optionIds" in r) return r.optionIds.length === 0;
  if ("text" in r) return r.text.trim() === "";
  if ("blanks" in r) return r.blanks.every((b) => b.trim() === "");
  if ("value" in r) return r.value.trim() === "";
  if ("pairs" in r) return Object.keys(r.pairs).length === 0;
  return true;
}

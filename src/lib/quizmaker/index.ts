import "server-only";

import { runForUser } from "@/lib/ai/run";
import { stripPersonal } from "@/lib/help/agent-core";
import { entitlement } from "@/lib/plans";

import { QUIZ_CONTRACT } from "./contract";
import { MIN_GOOD, parseQuiz, systemPrompt, TEXT_MIN_WORDS, userPrompt, words, type QuizLang, type QuizQuestion } from "./rules";

/*
 * Quiz maker (Step 18): a practice MCQ quiz from the person's own study text. Signed-in only, a
 * monthly quota per person (plan feature `ai.quizmaker`) and a site-wide daily cap (Admin →
 * Settings → AI budget → quizmaker). Closed while the person has a live exam running. The quiz
 * goes to the browser with its answers (it is the person's own practice, never an exam); nothing
 * is stored and personal details are removed before the AI call. A reply with too few usable
 * questions is not counted.
 */

export type QuizResult = { ok: true; questions: QuizQuestion[]; remaining: number | null } | { ok: false; error: "too_short" | "exam" | "quota" | "busy" | "empty" | "unavailable" | "rejected" };

export async function quizAllowance(userId: string) {
  const e = await entitlement(userId, "ai.quizmaker");
  return { allowed: e.allowed, remaining: e.remaining };
}

export async function makeQuiz(userId: string, input: { text: string; count: number; lang: QuizLang }): Promise<QuizResult> {
  if (words(input.text) < TEXT_MIN_WORDS) return { ok: false, error: "too_short" };
  const r = await runForUser({
    userId,
    feature: "ai.quizmaker",
    contract: QUIZ_CONTRACT,
    context: () => ({ lang: input.lang, count: input.count }),
    request: () => ({ system: systemPrompt(input.lang, input.count), user: userPrompt(stripPersonal(input.text)) }),
    parse: (text) => {
      const questions = parseQuiz(text, input.lang, input.count);
      return questions.length < Math.min(MIN_GOOD, input.count) ? null : questions;
    },
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" ? "empty" : r.error === "photo" ? "unavailable" : r.error };
  return { ok: true, questions: r.value, remaining: r.remaining };
}

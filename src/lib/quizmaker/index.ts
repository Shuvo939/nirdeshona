import "server-only";

import { AiBudgetError, completeJson, configuredProviders } from "@/lib/ai";
import { stripPersonal } from "@/lib/help/agent-core";
import { entitlement, recordUse } from "@/lib/plans";
import { inLiveExam } from "@/lib/tutor";

import { parseQuiz, systemPrompt, TEXT_MIN_WORDS, userPrompt, words, type QuizLang, type QuizQuestion } from "./rules";

/*
 * Quiz maker (Step 18): a practice MCQ quiz from the person's own study text. Signed-in only, a
 * monthly quota per person (plan feature `ai.quizmaker`) and a site-wide daily cap (Admin →
 * Settings → AI budget → quizmaker). Closed while the person has a live exam running. The quiz
 * goes to the browser with its answers (it is the person's own practice, never an exam); nothing
 * is stored and personal details are removed before the AI call. A reply with too few usable
 * questions is not counted.
 */

export const MIN_GOOD = 3;

export type QuizResult = { ok: true; questions: QuizQuestion[]; remaining: number | null } | { ok: false; error: "too_short" | "exam" | "quota" | "busy" | "empty" | "unavailable" };

export async function quizAllowance(userId: string) {
  const e = await entitlement(userId, "ai.quizmaker");
  return { allowed: e.allowed, remaining: e.remaining };
}

export async function makeQuiz(userId: string, input: { text: string; count: number; lang: QuizLang }): Promise<QuizResult> {
  if (words(input.text) < TEXT_MIN_WORDS) return { ok: false, error: "too_short" };
  if (configuredProviders().length === 0) return { ok: false, error: "unavailable" };
  if (await inLiveExam(userId)) return { ok: false, error: "exam" };
  const allowance = await quizAllowance(userId);
  if (!allowance.allowed) return { ok: false, error: "quota" };

  let questions: QuizQuestion[] = [];
  try {
    const r = await completeJson({ system: systemPrompt(input.lang, input.count), user: userPrompt(stripPersonal(input.text)), maxOutputTokens: input.count > 5 ? 3500 : 2000, temperature: 0.4, feature: "quizmaker" });
    questions = parseQuiz(r.text, input.lang, input.count);
  } catch (err) {
    if (err instanceof AiBudgetError) return { ok: false, error: "busy" };
    console.warn("[quizmaker] ai", err instanceof Error ? err.message : err);
    return { ok: false, error: "unavailable" };
  }
  if (questions.length < Math.min(MIN_GOOD, input.count)) return { ok: false, error: "empty" };
  await recordUse(userId, "ai.quizmaker");
  return { ok: true, questions, remaining: allowance.remaining === null ? null : Math.max(0, allowance.remaining - 1) };
}

import "server-only";

import type { OwnErrorCode } from "@/lib/ai/own-rules";
import { runForUser } from "@/lib/ai/run";
import { stripPersonal } from "@/lib/help/agent-core";
import { runTitle } from "@/lib/study/run-rules";
import { saveRun } from "@/lib/study/runs";

import { QUIZ_CONTRACT } from "./contract";
import { MIN_GOOD, parseQuiz, systemPrompt, TEXT_MIN_WORDS, userPrompt, words, type Hardness, type QuizLang, type QuizQuestion, type QuizType } from "./rules";

/*
 * Quiz maker (Step 18): a practice quiz from the person's own study text. Signed-in only, paid
 * with AI credits (lib/credits). Closed while the person has a live exam running. The quiz
 * goes to the browser with its answers (it is the person's own practice, never an exam); it is kept
 * in their own history (lib/study/runs) and personal details are removed before the AI call. A reply
 * with too few usable questions is not charged.
 */

export type QuizRequest = { text: string; title?: string; count: number; type?: QuizType; hardness?: Hardness; avoid?: string[]; parentId?: string | null; lang: QuizLang };
export type QuizResult = { ok: true; /** Their own AI made it. */ own?: boolean; questions: QuizQuestion[]; runId: string | null; remaining: number | null } | { ok: false; error: "too_short" | "exam" | "quota" | "limit" | "price" | "busy" | "empty" | "unavailable" | "rejected" | `own_${OwnErrorCode}` };

export async function makeQuiz(userId: string, input: QuizRequest): Promise<QuizResult> {
  if (words(input.text) < TEXT_MIN_WORDS) return { ok: false, error: "too_short" };
  const { type = "mcq", hardness = "medium", avoid = [] } = input;
  const r = await runForUser({
    userId,
    action: input.count > 5 ? "quiz10" : "quiz5",
    contract: QUIZ_CONTRACT,
    context: () => ({ lang: input.lang, count: input.count, avoid }),
    request: () => ({ system: systemPrompt(input.lang, input.count, type, hardness), user: userPrompt(stripPersonal(input.text), avoid.map(stripPersonal)) }),
    parse: (text) => {
      const questions = parseQuiz(text, input.lang, input.count, input.text);
      return questions.length < Math.min(MIN_GOOD, input.count) ? null : questions;
    },
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" ? "empty" : r.error === "photo" ? "unavailable" : r.error };
  const runId = await saveRun(userId, "quiz", {
    title: input.title?.trim() || runTitle(input.text),
    input: { text: input.text, count: input.count, type, hardness },
    result: { questions: r.value },
    max: r.value.length,
    parentId: input.parentId,
  });
  return { ok: true, own: r.source === "user" || undefined, questions: r.value, runId, remaining: r.remaining };
}

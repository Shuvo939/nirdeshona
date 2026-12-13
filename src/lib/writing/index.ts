import "server-only";

import { AiBudgetError, completeJson, configuredProviders } from "@/lib/ai";
import { stripPersonal } from "@/lib/help/agent-core";
import { entitlement, recordUse } from "@/lib/plans";
import { inLiveExam } from "@/lib/tutor";

import { ANSWER_MIN_WORDS, parseFeedback, systemPrompt, userPrompt, words, type Feedback, type WritingInput, type WritingLang } from "./rules";

/*
 * Practice feedback on a written answer (Step 18). Signed-in only, a monthly quota per person
 * (plan feature `ai.writing`) and a site-wide daily cap (Admin → Settings → AI budget → writing).
 * Closed while the person has a live exam running, so it can't be used on a running paper.
 * Nothing is stored; personal details are removed before the AI call.
 */

export type WritingResult = ({ ok: true; remaining: number | null } & Feedback) | { ok: false; error: "too_short" | "exam" | "quota" | "busy" | "unavailable" };

export async function writingAllowance(userId: string) {
  const e = await entitlement(userId, "ai.writing");
  return { allowed: e.allowed, remaining: e.remaining };
}

export async function checkWriting(userId: string, input: WritingInput & { lang: WritingLang }): Promise<WritingResult> {
  if (words(input.answer) < ANSWER_MIN_WORDS) return { ok: false, error: "too_short" };
  if (configuredProviders().length === 0) return { ok: false, error: "unavailable" };
  if (await inLiveExam(userId)) return { ok: false, error: "exam" };
  const allowance = await writingAllowance(userId);
  if (!allowance.allowed) return { ok: false, error: "quota" };

  const clean = { ...input, question: stripPersonal(input.question), answer: stripPersonal(input.answer) };
  let fb: Feedback | null = null;
  try {
    const r = await completeJson({ system: systemPrompt(input.lang, input.marks, input.level), user: userPrompt(clean), maxOutputTokens: 1200, temperature: 0.2, feature: "writing" });
    fb = parseFeedback(r.text, input.marks);
  } catch (err) {
    if (err instanceof AiBudgetError) return { ok: false, error: "busy" };
    console.warn("[writing] ai", err instanceof Error ? err.message : err);
    return { ok: false, error: "unavailable" };
  }
  if (!fb) return { ok: false, error: "unavailable" };
  await recordUse(userId, "ai.writing");
  return { ok: true, remaining: allowance.remaining === null ? null : Math.max(0, allowance.remaining - 1), ...fb };
}

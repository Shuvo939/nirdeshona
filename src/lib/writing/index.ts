import "server-only";

import { runForUser } from "@/lib/ai/run";
import { stripPersonal } from "@/lib/help/agent-core";
import { entitlement } from "@/lib/plans";

import { WRITING_CONTRACT } from "./contract";
import { ANSWER_MIN_WORDS, parseFeedback, systemPrompt, userPrompt, words, type Feedback, type WritingInput, type WritingLang } from "./rules";

/*
 * Practice feedback on a written answer (Step 18). Signed-in only, a monthly quota per person
 * (plan feature `ai.writing`) and a site-wide daily cap (Admin → Settings → AI budget → writing).
 * Closed while the person has a live exam running, so it can't be used on a running paper.
 * Nothing is stored; personal details are removed before the AI call.
 */

export type WritingResult = ({ ok: true; remaining: number | null } & Feedback) | { ok: false; error: "too_short" | "exam" | "quota" | "busy" | "unavailable" | "rejected" };

export async function writingAllowance(userId: string) {
  const e = await entitlement(userId, "ai.writing");
  return { allowed: e.allowed, remaining: e.remaining };
}

export async function checkWriting(userId: string, input: WritingInput & { lang: WritingLang }): Promise<WritingResult> {
  if (words(input.answer) < ANSWER_MIN_WORDS) return { ok: false, error: "too_short" };
  const clean = { ...input, question: stripPersonal(input.question), answer: stripPersonal(input.answer) };
  const r = await runForUser({
    userId,
    feature: "ai.writing",
    contract: WRITING_CONTRACT,
    context: () => ({ lang: input.lang, marks: input.marks }),
    request: () => ({ system: systemPrompt(input.lang, input.marks, input.level), user: userPrompt(clean) }),
    parse: (text) => parseFeedback(text, input.marks),
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" || r.error === "photo" ? "unavailable" : r.error };
  return { ok: true, remaining: r.remaining, ...r.value };
}

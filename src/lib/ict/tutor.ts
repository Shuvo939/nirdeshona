import "server-only";

import { AiBudgetError, completeJson, configuredProviders } from "@/lib/ai";
import { entitlement, recordUse } from "@/lib/plans";
import { inLiveExam } from "@/lib/tutor";

import { byKey } from "./content";
import { bumpActivity } from "./progress";
import { lessonText, parseAnswer, systemPrompt, userPrompt, type TutorMode } from "./tutor-rules";

/*
 * The HSC ICT tutor: the site's AI tutor (same daily quota `ai.tutor` and the same site-wide
 * budget), told which lesson the student is on and given their code and output. Closed during a
 * live exam. Nothing of the conversation is stored; personal details are removed first.
 */
export type IctTutorResult = { ok: true; answer: string; remaining: number | null } | { ok: false; error: "exam" | "quota" | "busy" | "unavailable" };

export async function askIctTutor(input: { userId: string; mode: TutorMode; question: string; lesson?: string; code?: string; lang?: string; output?: string }): Promise<IctTutorResult> {
  if (configuredProviders().length === 0) return { ok: false, error: "unavailable" };
  if (await inLiveExam(input.userId)) return { ok: false, error: "exam" };
  const allowance = await entitlement(input.userId, "ai.tutor");
  if (!allowance.allowed) return { ok: false, error: "quota" };
  const found = input.lesson ? byKey(input.lesson) : null;
  const lesson = found ? { title: found.lesson.title, text: lessonText(found.lesson.blocks) } : null;
  let answer: string | null = null;
  try {
    const r = await completeJson({ system: systemPrompt(input.mode, lesson), user: userPrompt(input), maxOutputTokens: 1100, temperature: 0.3, feature: "tutor" });
    answer = parseAnswer(r.text);
  } catch (err) {
    if (err instanceof AiBudgetError) return { ok: false, error: "busy" };
    console.warn("[ict-tutor]", err instanceof Error ? err.message : err);
    return { ok: false, error: "unavailable" };
  }
  if (!answer) return { ok: false, error: "unavailable" };
  await recordUse(input.userId, "ai.tutor");
  await bumpActivity(input.userId, "tutor").catch(() => {});
  return { ok: true, answer, remaining: allowance.remaining === null ? null : Math.max(0, allowance.remaining - 1) };
}

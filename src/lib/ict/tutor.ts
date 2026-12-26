import "server-only";

import { AiBudgetError, completeJson, completeJsonWithFile, configuredProviders, fileReaderConfigured } from "@/lib/ai";
import { entitlement, recordUse } from "@/lib/plans";
import { inLiveExam } from "@/lib/tutor";

import { byKey } from "./content";
import { bumpActivity } from "./progress";
import { lessonText, parseAnswer, systemPrompt, userPrompt, type Turn, type TutorMode } from "./tutor-rules";

/*
 * The HSC ICT tutor: the site's AI tutor (same daily quota `ai.tutor` and the same site-wide
 * budget), told which lesson the student is on and given their code and output. Closed during a
 * live exam. Nothing of the conversation or a photo is stored (the browser keeps the chats);
 * personal details are removed first.
 */
export type IctTutorResult = { ok: true; answer: string; remaining: number | null } | { ok: false; error: "exam" | "quota" | "busy" | "photo" | "unavailable" };

export async function askIctTutor(input: { userId: string; mode: TutorMode; question: string; lesson?: string; code?: string; lang?: string; output?: string; history?: Turn[]; photo?: ArrayBuffer }): Promise<IctTutorResult> {
  if (input.photo && !fileReaderConfigured()) return { ok: false, error: "photo" };
  if (configuredProviders().length === 0) return { ok: false, error: "unavailable" };
  if (await inLiveExam(input.userId)) return { ok: false, error: "exam" };
  const allowance = await entitlement(input.userId, "ai.tutor");
  if (!allowance.allowed) return { ok: false, error: "quota" };
  const found = input.lesson ? byKey(input.lesson) : null;
  const lesson = found ? { title: found.lesson.title, text: lessonText(found.lesson.blocks) } : null;
  let answer: string | null = null;
  try {
    const req = { system: systemPrompt(input.mode, lesson, !!input.photo), user: userPrompt({ ...input, photo: !!input.photo }), maxOutputTokens: 1600, temperature: 0.3, feature: "tutor" };
    const r = input.photo ? await completeJsonWithFile(req, { data: input.photo, mime: "image/jpeg" }) : await completeJson(req);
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

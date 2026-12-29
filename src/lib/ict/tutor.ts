import "server-only";

import { runForUser, type RunStep } from "@/lib/ai/run";
import { ICT_TUTOR_CONTRACT } from "@/lib/tutor/contract";

import { byKey } from "./content";
import { bumpActivity } from "./progress";
import { lessonText, parseAnswer, systemPrompt, unsigned, userPrompt, type Turn, type TutorMode } from "./tutor-rules";

/*
 * The HSC ICT tutor: the site's AI tutor (the same AI credits), told which lesson the student is on and given their code and output. Closed during a
 * live exam. Nothing of the conversation or a photo is stored (the browser keeps the chats);
 * personal details are removed first.
 */
export type IctTutorResult = { ok: true; answer: string; remaining: number | null; model: string; version: string; receipt: string } | { ok: false; error: "exam" | "quota" | "busy" | "photo" | "unavailable" | "rejected" };

export async function askIctTutor(input: { userId: string; onStep?: (s: RunStep) => void; stopped?: AbortSignal; mode: TutorMode; question: string; lesson?: string; code?: string; lang?: string; output?: string; history?: Turn[]; photo?: ArrayBuffer; manner?: string; trial?: boolean }): Promise<IctTutorResult> {
  const r = await runForUser({
    userId: input.userId,
    action: "tutor",
    contract: ICT_TUTOR_CONTRACT,
    context: () => ({ question: input.question, code: input.code?.trim() ? input.lang : undefined }),
    photo: input.photo,
    trial: input.trial,
    onStep: input.onStep,
    stopped: input.stopped,
    request: () => {
      const found = input.lesson ? byKey(input.lesson) : null;
      const lesson = found ? { title: found.lesson.title, text: lessonText(found.lesson.blocks) } : null;
      return { system: systemPrompt(input.mode, lesson, !!input.photo, input.manner), user: userPrompt({ ...input, photo: !!input.photo }) };
    },
    parse: (text) => parseAnswer(text) || null,
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" ? "unavailable" : r.error };
  if (!input.trial) await bumpActivity(input.userId, "tutor").catch(() => {});
  return { ok: true, answer: unsigned(r.value, input.question), remaining: r.remaining, model: r.model, version: ICT_TUTOR_CONTRACT.id, receipt: r.receipt };
}

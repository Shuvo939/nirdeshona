import "server-only";

import type { OwnErrorCode } from "@/lib/ai/own-rules";
import { runForUser, type RunStep } from "@/lib/ai/run";
import type { Consent, Standing } from "@/lib/credits";
import { ICT_TUTOR_CONTRACT } from "@/lib/tutor/contract";
import type { ToKeep } from "@/lib/tutor/keep";

import { kitContent } from "@/lib/course-kit/all";
import { byKeyIn } from "@/lib/course-kit/content";
import { bumpActivity } from "./progress";
import { lessonText, parseAnswer, systemPrompt, unsigned, userPrompt, type Turn, type TutorMode } from "./tutor-rules";

/*
 * The HSC ICT tutor: the site's AI tutor (the same AI credits), told which lesson the student is on and given their code and output. Closed during a
 * live exam. Nothing of the conversation or a photo is stored (the browser keeps the chats);
 * personal details are removed first.
 */
export type IctTutorResult = { ok: true; /** Their own AI made it. */ own?: boolean; answer: string; remaining: number | null; /** Credits really taken. */ cost: number; stands: Standing | null; model: string; version: string; receipt: string; keep: ToKeep } | { ok: false; error: "exam" | "quota" | "limit" | "price" | "busy" | "photo" | "unavailable" | "rejected" | `own_${OwnErrorCode}` };

export async function askIctTutor(input: { userId: string; /** With their own AI. */ own?: boolean; onStep?: (s: RunStep) => void; stopped?: AbortSignal; mode: TutorMode; question: string; lesson?: string; code?: string; lang?: string; output?: string; history?: Turn[]; photo?: ArrayBuffer; manner?: string; trial?: boolean; /** lib/ai/run: the same question again isn't paid twice. */ key?: string; consent?: Consent; again?: () => Promise<boolean> }): Promise<IctTutorResult> {
  const ict = input.lesson ? await kitContent("ict", true).catch(() => null) : null;
  const found = ict && input.lesson ? byKeyIn(ict, input.lesson) : null;
  // A text that can't be read just now: she still answers, only without the lesson.
  const own = found ? await ict!.lesson(input.lesson!).catch(() => null) : null;
  const r = await runForUser({
    userId: input.userId,
    action: "tutor",
    contract: ICT_TUTOR_CONTRACT,
    context: () => ({ question: input.question, code: input.code?.trim() ? input.lang : undefined }),
    photo: input.photo,
    trial: input.trial,
    own: input.own,
    key: input.key,
    consent: input.consent,
    again: input.again,
    onStep: input.onStep,
    stopped: input.stopped,
    request: () => {
      const lesson = found && own ? { title: found.lesson.title, text: lessonText(own.blocks) } : null;
      return { system: systemPrompt(input.mode, lesson, !!input.photo, input.manner), user: userPrompt({ ...input, photo: !!input.photo }) };
    },
    parse: parseAnswer,
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" ? "unavailable" : r.error };
  if (!input.trial) await bumpActivity(input.userId, "tutor").catch(() => {});
  return { ok: true, own: r.source === "user" || undefined, answer: unsigned(r.value.answer, input.question), keep: r.value.keep, remaining: r.remaining, cost: r.cost, stands: r.stands, model: r.model, version: ICT_TUTOR_CONTRACT.id, receipt: r.receipt };
}

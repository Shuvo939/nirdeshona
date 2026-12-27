"use server";

import { z } from "zod";

import { actionUser } from "@/lib/auth/action";
import { roleAtLeast } from "@/lib/auth/roles";
import { isLocale } from "@/lib/i18n/config";
import { KINDS, type QuizAnswer, type QuizQuestion } from "@/lib/quizmaker/rules";
import { RUN_TOOLS, type RunRow, type RunTool } from "@/lib/study/run-rules";
import { editQuiz, listRuns, rateRun, renameRun, saveAnswers, shareRun, trashRuns } from "@/lib/study/runs";

/* The signed-in person's own tool history (lib/study/runs). */

const Id = z.uuid();
const List = z.object({ tool: z.enum(RUN_TOOLS).optional(), q: z.string().max(120).optional(), before: z.iso.datetime().optional() });

export async function myRuns(input: { tool?: RunTool; q?: string; before?: string }): Promise<RunRow[]> {
  const user = await actionUser();
  const p = List.safeParse(input);
  return p.success ? listRuns(user.id, p.data) : [];
}

export async function renameMyRun(id: string, title: string): Promise<boolean> {
  const user = await actionUser();
  const t = z.string().trim().min(1).max(200).safeParse(title);
  return Id.safeParse(id).success && t.success && (await renameRun(user.id, id, t.data));
}

export async function trashMyRuns(ids: string[]): Promise<number> {
  const user = await actionUser();
  const p = z.array(Id).min(1).max(100).safeParse(ids);
  return p.success ? trashRuns(user.id, p.data) : 0;
}

export async function rateMyRun(id: string, helpful: boolean): Promise<boolean> {
  const user = await actionUser();
  return Id.safeParse(id).success && rateRun(user.id, id, helpful === true);
}

const Answers = z.array(z.object({ pick: z.number().int().min(0).max(9).optional(), text: z.string().max(1000).optional(), self: z.boolean().optional() }).nullable()).max(50);

export async function saveMyAnswers(id: string, answers: QuizAnswer[], done: boolean): Promise<boolean> {
  const user = await actionUser();
  const p = Answers.safeParse(answers);
  return Id.safeParse(id).success && p.success && saveAnswers(user.id, id, p.data, done === true);
}

const text = (max: number) => z.string().trim().max(max);
const Quiz = z
  .array(
    z
      .object({ kind: z.enum(KINDS), stem: text(1200).min(1), options: z.array(text(300).min(1)).max(4), correct: z.number().int().min(-1).max(3), accept: z.array(text(300).min(1)).max(5), explanation: text(2000), line: text(400) })
      .refine((q) => (q.kind === "mcq" || q.kind === "tf" ? q.correct >= 0 && q.correct < q.options.length : q.accept.length > 0)),
  )
  .min(1)
  .max(50);

export async function editMyQuiz(id: string, questions: QuizQuestion[]): Promise<boolean> {
  const user = await actionUser();
  const p = Quiz.safeParse(questions);
  return Id.safeParse(id).success && p.success && editQuiz(user.id, id, p.data);
}

/** Makes (or ends) the public link of one result. The second warning-free try counts as confirmed (lib/moderation). */
export async function shareMyRun(id: string, on: boolean, lang: string): Promise<{ key: string | null } | { error: string }> {
  const user = await actionUser();
  if (!Id.safeParse(id).success || !isLocale(lang)) return { error: "invalid" };
  const r = await shareRun({ id: user.id, staff: roleAtLeast(user.role, "teacher") }, id, on === true, lang);
  return r.ok ? { key: r.key } : { error: r.screen?.error ?? "invalid" };
}

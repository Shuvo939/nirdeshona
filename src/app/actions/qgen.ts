"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { MAX_JOB, requestGeneration, resumeJob, stopJob } from "@/lib/qgen";
import { QGEN_TYPES } from "@/lib/qgen/checks";

const pct = z.coerce.number().int().min(0).max(100);
const Input = z
  .object({
    subjectId: z.uuid("Pick a subject"),
    chapterId: z.union([z.uuid(), z.literal("")]).transform((v) => v || null),
    count: z.coerce.number().int().min(1).max(MAX_JOB),
    types: z.array(z.enum(QGEN_TYPES)).min(1, "Pick at least one type"),
    easy: pct,
    medium: pct,
    hard: pct,
    language: z.enum(["bn", "en"]),
    instructions: z.string().trim().max(500).transform((v) => v || null),
  })
  .refine((v) => v.easy + v.medium + v.hard > 0, { message: "The difficulty mix is empty", path: ["easy"] });

const path = "/[lang]/admin/questions/factory";

/** Start a generation job (editor+: it spends the AI budget). */
export async function startGeneration(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const parsed = Input.safeParse({
    subjectId: form.get("subjectId"),
    chapterId: form.get("chapterId") ?? "",
    count: form.get("count"),
    types: form.getAll("types"),
    easy: form.get("easy"),
    medium: form.get("medium"),
    hard: form.get("hard"),
    language: form.get("language"),
    instructions: form.get("instructions") ?? "",
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const v = parsed.data;
  const r = await requestGeneration({ subjectId: v.subjectId, chapterId: v.chapterId, types: v.types, count: v.count, mix: { easy: v.easy, medium: v.medium, hard: v.hard }, language: v.language, instructions: v.instructions }, user.id);
  if ("error" in r) return { error: r.error === "not_configured" ? "No AI provider is configured." : "That subject or syllabus part no longer exists." };
  await logActivity(user.id, "qgen.start", { type: "qgen_job", id: r.jobId }, { count: v.count, subjectId: v.subjectId, chapterId: v.chapterId });
  revalidatePath(path, "page");
  return { ok: true, id: r.jobId };
}

export async function controlGeneration(id: string, what: "stop" | "resume"): Promise<{ ok: boolean }> {
  const user = await actionUser("editor");
  if (!z.uuid().safeParse(id).success) return { ok: false };
  const ok = what === "stop" ? await stopJob(id) : await resumeJob(id);
  if (ok) await logActivity(user.id, `qgen.${what}`, { type: "qgen_job", id });
  revalidatePath(path, "page");
  return { ok };
}

/** Queue the starter bank's next batch (docs/QUESTION_BANK.md P7). Editor+: it spends the AI budget. */
export async function queueStarter(): Promise<{ ok: true; jobs: number; questions: number } | { ok: false; error: string }> {
  const user = await actionUser("editor");
  const { queueStarterBatch } = await import("@/lib/qgen/starter");
  const r = await queueStarterBatch(user.id);
  if ("error" in r) {
    const error = { pilot: "Finish the pilot first: publish or reject the factory's questions in review.", not_configured: "No AI provider is configured.", nothing: "Nothing to queue: targets are met, review is full, or today's AI budget is used." }[r.error];
    return { ok: false, error };
  }
  const total = r.queued.reduce((s, j) => s + j.count, 0);
  await logActivity(user.id, "qgen.starter", { type: "qgen_job", id: r.jobIds[0] ?? "" }, { jobs: r.jobIds.length, questions: total });
  revalidatePath("/[lang]/admin/questions/starter", "page");
  revalidatePath(path, "page");
  return { ok: true, jobs: r.jobIds.length, questions: total };
}

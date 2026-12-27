"use server";

import { and, inArray, isNotNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { questionOptions, questions, questionSources } from "@/lib/db/schema";
import { lackingCriteria } from "@/lib/exam/criteria-guard";
import { QUEUE_STATUSES } from "@/lib/exam/review-queue";
import { IMPORT_TYPES, importsOf, refreshVerified, requestImport, retryImport } from "@/lib/papers";

const opt = (max: number) => z.string().trim().max(max).transform((v) => v || null);
const Input = z.object({
  fileKey: z.string().trim().min(1, "Upload the paper first").max(300),
  mime: z.enum(IMPORT_TYPES as [string, ...string[]], { message: "PDF, JPG, PNG or WebP only" }),
  fileName: opt(200),
  subjectId: z.uuid("Pick a subject"),
  chapterId: z.union([z.uuid(), z.literal("")]).transform((v) => v || null),
  authority: opt(60),
  exam: z.string().trim().min(2, "Name the exam").max(120),
  year: z.union([z.coerce.number().int().min(1950).max(2100), z.literal("")]).transform((v) => (v === "" ? null : v)),
  paperRef: opt(60),
  language: z.enum(["bn", "en"]),
});

const PATH = "/[lang]/admin/questions/papers";

/** Upload done → start reading the paper (editor+: it spends the AI budget). */
export async function startImport(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const g = (k: string) => form.get(k) ?? "";
  const parsed = Input.safeParse({ fileKey: g("fileKey"), mime: g("mime"), fileName: g("fileName"), subjectId: g("subjectId"), chapterId: g("chapterId"), authority: g("authority"), exam: g("exam"), year: g("year"), paperRef: g("paperRef"), language: g("language") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const r = await requestImport({ ...parsed.data, language: parsed.data.language as "bn" | "en" }, user.id);
  if ("error" in r) return { error: r.error === "not_configured" ? "Reading papers needs the Gemini key (GEMINI_API_KEY)." : r.error === "bad_file" ? "Upload the paper here (PDF or image)." : "That subject no longer exists." };
  await logActivity(user.id, "paper.import", { type: "paper_import", id: r.id }, { exam: parsed.data.exam, year: parsed.data.year });
  revalidatePath(PATH, "page");
  return { ok: true, id: r.id };
}

export async function retryPaperImport(id: string): Promise<{ ok: boolean }> {
  const user = await actionUser("editor");
  if (!z.uuid().safeParse(id).success) return { ok: false };
  const ok = await retryImport(id);
  if (ok) await logActivity(user.id, "paper.retry", { type: "paper_import", id });
  revalidatePath(PATH, "page");
  return { ok };
}

/**
 * The side-by-side check: "matches the paper" verifies the past-paper source (who, when) and publishes the
 * question; reject keeps it out. Only waiting questions with exactly one correct option are published.
 */
export async function checkPaperQuestions(ids: string[], decision: "approve" | "reject"): Promise<{ ok: boolean; done: string[]; skipped: number }> {
  const user = await actionUser("teacher");
  // Papers belong to the platform: checking them is staff work, not an instructor's.
  if (user.instructorOnly) return { ok: false, done: [], skipped: ids.length };
  const valid = ids.filter((i) => z.uuid().safeParse(i).success).slice(0, 100);
  if (!valid.length || (decision !== "approve" && decision !== "reject")) return { ok: false, done: [], skipped: 0 };
  const waiting = await db.select({ id: questions.id }).from(questions).where(and(inArray(questions.id, valid), inArray(questions.status, [...QUEUE_STATUSES])));
  let ready = waiting.map((w) => w.id);
  if (decision === "approve" && ready.length) {
    const opts = await db.select({ questionId: questionOptions.questionId, isCorrect: questionOptions.isCorrect }).from(questionOptions).where(inArray(questionOptions.questionId, ready));
    ready = ready.filter((id) => opts.filter((o) => o.questionId === id && o.isCorrect).length === 1);
    const lacking = await lackingCriteria(ready);
    ready = ready.filter((id) => !lacking.has(id));
  }
  if (ready.length) {
    await db.transaction(async (tx) => {
      await tx
        .update(questions)
        .set({ status: decision === "approve" ? "active" : "rejected", updatedAt: new Date() })
        .where(or(inArray(questions.id, ready), inArray(questions.parentId, ready)));
      if (decision === "approve")
        await tx
          .update(questionSources)
          .set({ verifiedBy: user.id, verifiedAt: new Date() })
          .where(and(inArray(questionSources.questionId, ready), isNotNull(questionSources.importId)));
    });
    await refreshVerified(await importsOf(ready));
    await logActivity(user.id, `paper.check_${decision}`, { type: "question", id: ready[0] }, { count: ready.length, ids: ready.slice(0, 20) });
  }
  revalidatePath(PATH, "layout");
  return { ok: true, done: ready, skipped: valid.length - ready.length };
}


"use server";

import { and, desc, eq, ilike, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { canEditExam, NOT_YOURS } from "@/lib/auth/ownership";
import { db } from "@/lib/db";
import { examQuestions, exams, questions, subjects } from "@/lib/db/schema";

import { searchQuestionBank } from "./exams";

/*
 * Studio's own small actions. The exam form, question list, duplicate and delete use the same
 * actions as the console (app/actions/exams.ts), which check ownership themselves.
 */

/** Question picker: the active bank, or my own questions (drafts included, so I can build with them). */
export async function studioSearchQuestions(q: string, scope: "bank" | "mine", subjectId?: string) {
  if (scope === "bank") return searchQuestionBank(q, subjectId);
  const user = await actionUser("teacher");
  const text = q.trim().slice(0, 100);
  const rows = await db
    .select({ id: questions.id, type: questions.type, stem: questions.stem, marks: questions.marks, subject: subjects.nameEn })
    .from(questions)
    .leftJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(
      and(
        eq(questions.createdBy, user.id),
        isNull(questions.parentId),
        inArray(questions.status, ["active", "draft", "review", "ai_checked"]),
        subjectId && z.uuid().safeParse(subjectId).success ? eq(questions.subjectId, subjectId) : undefined,
        text ? ilike(questions.stem, `%${text.replace(/[%_\\]/g, (m) => `\\${m}`)}%`) : undefined,
      ),
    )
    .orderBy(desc(questions.updatedAt))
    .limit(40);
  return rows.map((r) => ({ id: r.id, type: r.type, stem: r.stem.replace(/[#*_>`]/g, "").slice(0, 200), marks: Number(r.marks), subject: r.subject }));
}

/** Open or close an exam in one tap (opening needs questions, as in the full form). */
export async function studioExamStatus(examId: string, status: "open" | "closed" | "draft"): Promise<ActionState> {
  const user = await actionUser("teacher");
  if (!z.uuid().safeParse(examId).success || !["open", "closed", "draft"].includes(status)) return { error: "invalid" };
  if (!(await canEditExam(user, examId))) return { error: NOT_YOURS };
  if (status === "open") {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(examQuestions).where(eq(examQuestions.examId, examId));
    if (n === 0) return { error: "Add questions before opening the exam (save it as draft first)." };
  }
  await db.update(exams).set({ status, updatedAt: new Date() }).where(eq(exams.id, examId));
  await logActivity(user.id, "exam.status", { type: "exam", id: examId }, { status, from: "studio" });
  revalidatePath("/[lang]/exams", "page");
  return { ok: true };
}

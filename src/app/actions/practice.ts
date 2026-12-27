"use server";

import { and, eq, isNull, lte, or } from "drizzle-orm";
import { z } from "zod";

import { ActionError, actionUser } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { attemptAnswers, examAttempts, exams } from "@/lib/db/schema";
import { PracticeSetup } from "@/lib/exam/custom-input";
import { addFolder, addMissed, asCards, deleteFolder, isSaved, keepSet, noteOn, putInFolder, renameFolder, reviseNow, savedQuestions, saveQuestion, touchSet, trashSaved, trashSet, type Folder, type PracticeSet } from "@/lib/exam/saved";
import { addOwnCards } from "@/lib/study/own-cards";

type Result = { ok?: true; error?: string };
const id = z.uuid();
const ids = z.array(id).min(1).max(500);
const name = z.string().trim().min(1).max(60);

async function member<T extends object>(run: (userId: string) => Promise<T>): Promise<T | { error: string }> {
  try {
    return await run((await actionUser("student")).id);
  } catch (e) {
    if (e instanceof ActionError) return { error: "unauthorized" };
    throw e;
  }
}

/** The question is in one of their own finished results that is out. */
async function seenIn(userId: string, questionId: string): Promise<boolean> {
  const [seen] = await db
    .select({ id: attemptAnswers.id })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(
      and(
        eq(attemptAnswers.questionId, questionId),
        eq(examAttempts.userId, userId),
        or(eq(examAttempts.status, "graded"), eq(examAttempts.status, "grading")),
        or(isNull(exams.resultPublishAt), lte(exams.resultPublishAt, new Date())),
      ),
    )
    .limit(1);
  return !!seen;
}

/** Save or unsave a question to revise later — only from the student's own finished, visible results. */
export async function toggleQuestionBookmark(questionId: string): Promise<{ saved?: boolean; error?: string }> {
  return member(async (userId) => {
    if (!id.safeParse(questionId).success) return { error: "invalid" };
    if (!(await seenIn(userId, questionId))) return { error: "forbidden" };
    if (await isSaved(userId, questionId)) {
      await trashSaved(userId, [questionId]);
      return { saved: false };
    }
    await saveQuestion(userId, questionId);
    return { saved: true };
  });
}

/** Take questions off the saved list (30 days in the Trash). */
export async function unsaveQuestions(list: string[]): Promise<Result> {
  return member(async (userId): Promise<Result> => {
    if (!ids.safeParse(list).success) return { error: "invalid" };
    await trashSaved(userId, list);
    return { ok: true };
  });
}

/** The student's own revision note on a saved question. */
export async function saveQuestionNote(questionId: string, note: string): Promise<Result> {
  return member(async (userId): Promise<Result> => {
    if (!id.safeParse(questionId).success) return { error: "invalid" };
    await noteOn(userId, questionId, note.trim().slice(0, 1000) || null);
    return { ok: true };
  });
}

export async function saveFolder(folderId: string | null, title: string): Promise<{ folder?: Folder; error?: string }> {
  return member(async (userId): Promise<{ folder?: Folder; error?: string }> => {
    const n = name.safeParse(title);
    if (!n.success || (folderId && !id.safeParse(folderId).success)) return { error: "invalid" };
    if (folderId) return (await renameFolder(userId, folderId, n.data)) ? { folder: { id: folderId, name: n.data } } : { error: "not_found" };
    const folder = await addFolder(userId, n.data);
    return folder ? { folder } : { error: "too_many" };
  });
}

export async function removeFolder(folderId: string): Promise<Result> {
  return member(async (userId): Promise<Result> => (id.safeParse(folderId).success && (await deleteFolder(userId, folderId)) ? { ok: true } : { error: "not_found" }));
}

export async function moveToFolder(list: string[], folderId: string | null): Promise<Result> {
  return member(async (userId): Promise<Result> => {
    if (!ids.safeParse(list).success || (folderId && !id.safeParse(folderId).success)) return { error: "invalid" };
    return (await putInFolder(userId, list, folderId)) ? { ok: true } : { error: "not_found" };
  });
}

/** Saved questions into revision, due now: the ones it can ask as they are, the others as cards with question and answer. */
export async function reviseQuestions(list: string[]): Promise<{ n?: number; error?: string }> {
  return member(async (userId): Promise<{ n?: number; error?: string }> => {
    if (!ids.safeParse(list).success) return { error: "invalid" };
    const direct = new Set(await reviseNow(userId, list));
    const mine = new Set((await savedQuestions(userId)).map((q) => q.id));
    const cards = await asCards(list.filter((q) => mine.has(q) && !direct.has(q)));
    if (cards.length) await addOwnCards(userId, cards.slice(0, 100), "self");
    return { n: direct.size + cards.length };
  });
}

/** One question of a result into revision. */
export async function reviseQuestion(questionId: string): Promise<Result> {
  return member(async (userId): Promise<Result> => {
    if (!id.safeParse(questionId).success) return { error: "invalid" };
    if (!(await seenIn(userId, questionId))) return { error: "forbidden" };
    if ((await addMissed(userId, [questionId])).length) return { ok: true };
    return (await addOwnCards(userId, await asCards([questionId]), "self")) ? { ok: true } : { error: "invalid" };
  });
}

/** What was missed while learning goes to revision: only ones own practice can ask. */
export async function reviseMissed(list: string[]): Promise<{ n?: number; error?: string }> {
  return member(async (userId): Promise<{ n?: number; error?: string }> => {
    if (!ids.safeParse(list).success || list.length > 100) return { error: "invalid" };
    return { n: (await addMissed(userId, list)).length };
  });
}

/** Keep the present choice of own practice under a name. */
export async function keepPracticeSet(title: string, setup: z.input<typeof PracticeSetup>): Promise<{ set?: PracticeSet; error?: string }> {
  return member(async (userId): Promise<{ set?: PracticeSet; error?: string }> => {
    const [n, s] = [name.safeParse(title), PracticeSetup.safeParse(setup)];
    if (!n.success || !s.success) return { error: "invalid" };
    const set = await keepSet(userId, n.data, s.data);
    return set ? { set } : { error: "too_many" };
  });
}

export async function removePracticeSet(setId: string): Promise<Result> {
  return member(async (userId): Promise<Result> => (id.safeParse(setId).success && (await trashSet(userId, setId)) ? { ok: true } : { error: "not_found" }));
}

export async function usedPracticeSet(setId: string): Promise<Result> {
  return member(async (userId): Promise<Result> => {
    if (id.safeParse(setId).success) await touchSet(userId, setId);
    return { ok: true };
  });
}

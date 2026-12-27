import "server-only";

import { and, desc, eq, ilike, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { toolRuns } from "@/lib/db/schema";
import { screen, type ScreenResult } from "@/lib/moderation";
import type { Locale } from "@/lib/i18n/config";
import { readPrefs } from "@/lib/prefs";
import { quizScore, type QuizAnswer, type QuizQuestion } from "@/lib/quizmaker/rules";

import { publicText, runTitle, shared, type Run, type RunData, type RunRow, type RunTool } from "./run-rules";

/*
 * The history of the study tools (tool_runs): each person's own results, on every device. Kept
 * unless they switched it off (prefs.toolHistory), deleted ones wait 30 days in their Trash
 * (lib/trash/member), and nobody else sees one unless its owner makes a link for it.
 */

export const RUN_PAGE = 30;

/** Keeps a result; null when the person keeps no history. Never fails the tool that made it. */
export async function saveRun<T extends RunTool>(userId: string, tool: T, data: RunData[T] & { title: string; score?: number | null; max?: number | null; parentId?: string | null }): Promise<string | null> {
  try {
    if (!(await readPrefs(userId)).toolHistory) return null;
    const parent = data.parentId ? await db.select({ id: toolRuns.id }).from(toolRuns).where(and(eq(toolRuns.id, data.parentId), eq(toolRuns.userId, userId))) : [];
    const [r] = await db
      .insert(toolRuns)
      .values({ userId, tool, title: runTitle(data.title), input: data.input, result: data.result, score: data.score ?? null, max: data.max ?? null, parentId: parent[0]?.id ?? null })
      .returning({ id: toolRuns.id });
    return r.id;
  } catch (err) {
    console.error("[runs] save", err instanceof Error ? err.message : err);
    return null;
  }
}

const row = { id: toolRuns.id, tool: toolRuns.tool, title: toolRuns.title, score: toolRuns.score, max: toolRuns.max, shared: sql<boolean>`${toolRuns.shareKey} is not null`, createdAt: toolRuns.createdAt };
const asRow = (r: { tool: string; createdAt: Date } & Omit<RunRow, "tool" | "createdAt">): RunRow => ({ ...r, tool: r.tool as RunTool, createdAt: r.createdAt.toISOString() });

export async function listRuns(userId: string, o: { tool?: RunTool; q?: string; before?: string; limit?: number }): Promise<RunRow[]> {
  const q = o.q?.trim().replace(/[\\%_]/g, "\\$&");
  const rows = await db
    .select(row)
    .from(toolRuns)
    .where(and(eq(toolRuns.userId, userId), isNull(toolRuns.trashedAt), o.tool ? eq(toolRuns.tool, o.tool) : undefined, q ? ilike(toolRuns.title, `%${q}%`) : undefined, o.before ? lt(toolRuns.createdAt, new Date(o.before)) : undefined))
    .orderBy(desc(toolRuns.createdAt))
    .limit(o.limit ?? RUN_PAGE);
  return rows.map(asRow);
}

const asRun = (r: typeof toolRuns.$inferSelect): Run =>
  ({ id: r.id, tool: r.tool, title: r.title, input: r.input, result: r.result, score: r.score, max: r.max, parentId: r.parentId, shareKey: r.shareKey, helpful: r.helpful, createdAt: r.createdAt.toISOString() }) as unknown as Run;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** One of the person's own results, or null. */
export async function getRun<T extends RunTool>(userId: string, id: string | undefined, tool: T): Promise<Run<T> | null> {
  if (!id || !UUID.test(id)) return null;
  const [r] = await db.select().from(toolRuns).where(and(eq(toolRuns.id, id), eq(toolRuns.userId, userId), eq(toolRuns.tool, tool), isNull(toolRuns.trashedAt)));
  return r ? (asRun(r) as Run<T>) : null;
}

const mine = (userId: string, id: string) => and(eq(toolRuns.id, id), eq(toolRuns.userId, userId), isNull(toolRuns.trashedAt));

export async function renameRun(userId: string, id: string, title: string): Promise<boolean> {
  return (await db.update(toolRuns).set({ title: runTitle(title), updatedAt: new Date() }).where(mine(userId, id)).returning({ id: toolRuns.id })).length > 0;
}

/** Into the Trash; a shared link stops working at once. */
export async function trashRuns(userId: string, ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  return (await db.update(toolRuns).set({ trashedAt: new Date(), shareKey: null }).where(and(inArray(toolRuns.id, ids), eq(toolRuns.userId, userId), isNull(toolRuns.trashedAt))).returning({ id: toolRuns.id })).length;
}

export async function rateRun(userId: string, id: string, helpful: boolean): Promise<boolean> {
  return (await db.update(toolRuns).set({ helpful, updatedAt: new Date() }).where(mine(userId, id)).returning({ id: toolRuns.id })).length > 0;
}

/** A quiz's answers so far; the score is kept once it is finished. */
export async function saveAnswers(userId: string, id: string, given: QuizAnswer[], done: boolean): Promise<boolean> {
  const run = await getRun(userId, id, "quiz");
  if (!run) return false;
  const { questions } = run.result;
  const answers = questions.map((_, i) => given[i] ?? null);
  await db
    .update(toolRuns)
    .set({ result: { questions, answers }, ...(done ? { score: quizScore(questions, answers) } : {}), max: questions.length, updatedAt: new Date() })
    .where(mine(userId, id));
  return true;
}

/** Drops a question its owner doesn't want, or changes one (their own quiz, their own words). */
export async function editQuiz(userId: string, id: string, questions: QuizQuestion[]): Promise<boolean> {
  if (!(await getRun(userId, id, "quiz"))) return false;
  // A changed quiz is a new one to everyone who has its link: the link ends.
  await db.update(toolRuns).set({ result: { questions }, score: null, max: questions.length, shareKey: null, updatedAt: new Date() }).where(mine(userId, id));
  return true;
}

/** A link to one result, or its end. What becomes public passes the content filter first. */
export async function shareRun(user: { id: string; staff: boolean }, id: string, on: boolean, locale: Locale): Promise<{ ok: true; key: string | null } | { ok: false; screen?: Extract<ScreenResult, { ok: false }> }> {
  const [r] = await db.select().from(toolRuns).where(mine(user.id, id));
  if (!r) return { ok: false };
  if (!on) {
    await db.update(toolRuns).set({ shareKey: null }).where(mine(user.id, id));
    return { ok: true, key: null };
  }
  if (r.shareKey) return { ok: true, key: r.shareKey };
  const s = await screen({ userId: user.id, staff: user.staff, surface: "post", text: publicText(asRun(r)).slice(0, 12_000), locale });
  if (!s.ok) return { ok: false, screen: s };
  const key = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => "abcdefghijkmnpqrstuvwxyz23456789"[b & 31]).join("");
  await db.update(toolRuns).set({ shareKey: key }).where(mine(user.id, id));
  return { ok: true, key };
}

/** What the public page of a shared result shows (no name), or null. */
export async function sharedRun(key: string): Promise<Run | null> {
  if (!/^[a-z2-9]{12}$/.test(key)) return null;
  const [r] = await db.select().from(toolRuns).where(and(eq(toolRuns.shareKey, key), isNull(toolRuns.trashedAt)));
  return r ? shared(asRun(r)) : null;
}

/* ---------------------------------------------------------------- Trash */

export const trashedRuns = (userId: string) =>
  db.select({ id: toolRuns.id, tool: toolRuns.tool, title: toolRuns.title, at: toolRuns.trashedAt, score: toolRuns.score, max: toolRuns.max }).from(toolRuns).where(and(eq(toolRuns.userId, userId), isNotNull(toolRuns.trashedAt))).orderBy(desc(toolRuns.trashedAt)).limit(200);

const binned = (userId: string, id: string) => and(eq(toolRuns.id, id), eq(toolRuns.userId, userId), isNotNull(toolRuns.trashedAt));
export const restoreRun = async (userId: string, id: string) => (await db.update(toolRuns).set({ trashedAt: null }).where(binned(userId, id)).returning({ id: toolRuns.id })).length > 0;
export const eraseRun = async (userId: string, id: string) => (await db.delete(toolRuns).where(binned(userId, id)).returning({ id: toolRuns.id })).length > 0;
export const eraseOldRuns = async (before: Date) => (await db.delete(toolRuns).where(lt(toolRuns.trashedAt, before)).returning({ id: toolRuns.id })).length;

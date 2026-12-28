import "server-only";

import { desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { aiTasks } from "@/lib/db/schema";
import { forget, memo } from "@/lib/memo";

import { chainWith, cleanStep, isTask, type Step, type TaskId } from "./tasks";

/* The owner's choices of model per job. No row = the choice in lib/ai/tasks. Read once a minute per isolate. */

const KEY = "ai:tasks";

export async function taskChoices(): Promise<Partial<Record<TaskId, Step>>> {
  const rows = await memo(KEY, 60_000, () => db.select().from(aiTasks));
  const out: Partial<Record<TaskId, Step>> = {};
  for (const r of rows) {
    const s = isTask(r.task) && r.provider ? cleanStep(r.task, r.provider, r.model ?? "") : null;
    if (s) out[r.task as TaskId] = s;
  }
  return out;
}

/** The order of models for a job. If the choices can't be read, the usual order. */
export async function taskChain(task: TaskId): Promise<Step[]> {
  const chosen = await taskChoices().catch(() => ({}) as Partial<Record<TaskId, Step>>);
  return chainWith(task, chosen[task]);
}

export const taskRows = () => db.select().from(aiTasks).orderBy(desc(aiTasks.updatedAt));

/** Set (or with null, clear) the first model of a job; the one before is kept for "go back". */
export async function setTask(task: TaskId, step: Step | null, by: string): Promise<void> {
  const next = { provider: step?.provider ?? null, model: step?.model ?? null };
  await db
    .insert(aiTasks)
    .values({ task, ...next, by, updatedAt: new Date() })
    .onConflictDoUpdate({ target: aiTasks.task, set: { ...next, prevProvider: sql`${aiTasks.provider}`, prevModel: sql`${aiTasks.model}`, by, updatedAt: new Date() } });
  forget(KEY);
}

/** One press back to what it was before the last change. */
export async function undoTask(task: TaskId, by: string): Promise<Step | null> {
  const [r] = await db.select().from(aiTasks).where(eq(aiTasks.task, task));
  if (!r) return null;
  const step = r.prevProvider ? cleanStep(task, r.prevProvider, r.prevModel ?? "") : null;
  await setTask(task, step, by);
  return step;
}

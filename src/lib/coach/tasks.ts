import "server-only";

import { and, asc, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { studyTasks } from "@/lib/db/schema";
import { freePlace, itemsOn, type Activity } from "@/lib/study/plan-items";
import { getBoard, getPlan, updateTask } from "@/lib/study/planner";
import { addDays, dhakaNow } from "@/lib/study/planner-rules";
import { refreshReminder } from "@/lib/study/remind";

import { topicName, type CoachPlan, type CoachStats } from "./rules";

/* The coach's 7-day plan as things to do: rows of study_tasks, first without a day, then in the routine. */

export type PlanTask = { id: string; pos: number; title: string; minutes: number; activity: Activity; subjectId: string | null; chapterId: string | null; courseId: null; day: string | null; startMin: number | null; done: boolean; auto: boolean };

/** The tasks of a new plan. Those of the plan before that were never put in the routine nor done go away with it. */
export async function savePlanTasks(userId: string, batch: string, plan: CoachPlan, stats: CoachStats) {
  await db.delete(studyTasks).where(and(eq(studyTasks.userId, userId), eq(studyTasks.source, "coach"), isNull(studyTasks.day), isNull(studyTasks.doneAt)));
  const rows = plan.steps.flatMap((s) => {
    if (typeof s === "string") return [];
    const t = stats.topics.find((x) => topicName(x) === s.topic);
    return [{ userId, batch, source: "coach", pos: s.day, minutes: s.minutes, title: s.text, activity: s.activity, subjectId: t?.subjectId ?? null, chapterId: t?.chapterId ?? null }];
  });
  if (rows.length) await db.insert(studyTasks).values(rows);
}

export async function tasksOf(userId: string, batch: string): Promise<PlanTask[]> {
  const rows = await db
    .select({ id: studyTasks.id, pos: studyTasks.pos, title: studyTasks.title, minutes: studyTasks.minutes, activity: sql<Activity>`${studyTasks.activity}`, subjectId: studyTasks.subjectId, chapterId: studyTasks.chapterId, day: studyTasks.day, startMin: studyTasks.startMin, doneAt: studyTasks.doneAt, auto: studyTasks.auto })
    .from(studyTasks)
    .where(and(eq(studyTasks.userId, userId), eq(studyTasks.batch, batch), isNull(studyTasks.trashedAt)))
    .orderBy(asc(studyTasks.pos), asc(studyTasks.createdAt));
  return rows.map(({ doneAt, ...t }) => ({ ...t, courseId: null, done: !!doneAt }));
}

/** Gives the open tasks of a plan their days from today, each at a free time of that day. Returns how many. */
export async function planTasks(userId: string, batch: string): Promise<number> {
  const open = (await tasksOf(userId, batch)).filter((t) => !t.day && !t.done);
  if (!open.length) return 0;
  const now = dhakaNow();
  const last = addDays(now.day, 14);
  const [board, plan] = await Promise.all([getBoard(userId, now.day, last), getPlan(userId)]);
  // Day one is today, or tomorrow once the evening is over.
  const shift = now.minute > 21 * 60 ? 1 : 0;
  const first = open[0].pos;
  let n = 0;
  for (const t of open) {
    for (let k = Math.min(7, t.pos - first + shift); k <= 14; k++) {
      const day = addDays(now.day, k);
      const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
      const usual = plan.setup?.days.find((d) => d.weekday === weekday)?.startMin ?? itemsOn(board, day).find((i) => i.startMin !== null)?.startMin ?? 18 * 60;
      const at = freePlace(board, day, t.minutes, k === 0 ? Math.max(usual, now.minute + 10) : usual);
      if (at === null) continue;
      await updateTask(userId, t.id, { day, startMin: at });
      board.tasks.push({ ...t, day, startMin: at, note: null, source: "coach", movedFrom: null });
      n++;
      break;
    }
  }
  await refreshReminder(userId);
  return n;
}

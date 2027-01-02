"use server";

import { z } from "zod";

import { ActionError, actionUser } from "@/lib/auth/action";
import { coachStats } from "@/lib/coach";
import { topicName } from "@/lib/coach/rules";
import { planTasks } from "@/lib/coach/tasks";
import { isLocale } from "@/lib/i18n/config";
import { plannerText } from "@/lib/i18n/planner";
import { ACTIVITIES, buildWeek, type NewSession } from "@/lib/study/plan-items";
import {
  addFocus,
  addSession,
  addTasks,
  deleteSession,
  deleteTask,
  FOCUS_MAX,
  FOCUS_MIN,
  getSessions,
  getPlan,
  getTasks,
  plannerChoices,
  replaceRoutine,
  restorePlan,
  restoreRoutine,
  savePlan,
  sessionCount,
  setCheck,
  setTaskDone,
  updateSession,
  updateTask,
  type NewTask,
  type PlannerChoices,
} from "@/lib/study/planner";
import { addDays, DAY_MINUTES, daysLeft, dhakaNow, MAX_MINUTES, MAX_SESSIONS, MIN_MINUTES } from "@/lib/study/planner-rules";

/*
 * Study planner actions: every row belongs to the signed-in member and every query is scoped to
 * their id, so no other checks are needed. Members change only their own plan (no activity log).
 */

export type PlannerResult = { ok?: true; error?: string };

async function me() {
  try {
    return await actionUser("student");
  } catch (e) {
    if (e instanceof ActionError) return null;
    throw e;
  }
}

/** One signed-in change with checked input. */
async function change<T>(schema: z.ZodType<T, unknown>, input: unknown, run: (userId: string, data: T) => Promise<boolean | string | void>): Promise<PlannerResult> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const p = schema.safeParse(input);
  if (!p.success) return { error: "invalid" };
  try {
    const r = await run(user.id, p.data);
    return typeof r === "string" ? { error: r } : r === false ? { error: "not_found" } : { ok: true };
  } catch (e) {
    console.error("[planner]", e instanceof Error ? e.message : e);
    return { error: "failed" };
  }
}

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(d)));
const text = (max: number) => z.string().trim().max(max);
const id = z.uuid();
const weekday = z.number().int().min(0).max(6);
const startMin = z.number().int().min(0).max(DAY_MINUTES - 1);
const minutes = z.number().int().min(MIN_MINUTES).max(MAX_MINUTES);
const fits = (s: { startMin?: number | null; minutes: number }) => s.startMin === null || s.startMin === undefined || s.startMin + s.minutes <= DAY_MINUTES;

const what = {
  activity: z.enum(ACTIVITIES),
  subjectId: id.nullable(),
  chapterId: id.nullable(),
  courseId: id.nullable(),
  note: text(200).nullable().transform((s) => s || null),
  minutes,
};
const Session = z.object({ ...what, weekday, startMin, subject: text(60).min(1) }).refine(fits);
const Task = z.object({ ...what, day, startMin: startMin.nullable(), title: text(200).min(1) }).refine(fits);
/** A task may lie up to a month back (to tick it) and a year ahead. */
const near = (d: string) => d >= addDays(dhakaNow().day, -31) && d <= addDays(dhakaNow().day, 370);

export async function savePlanAction(input: { title: string; targetDate: string }): Promise<PlannerResult> {
  return change(z.object({ title: text(80).transform((s) => s || null), targetDate: z.union([z.literal(""), day]).transform((s) => s || null) }), input, (user, p) => savePlan(user, p));
}

export async function saveSessionAction(sessionId: string | null, input: z.input<typeof Session>): Promise<PlannerResult> {
  return change(z.object({ id: id.nullable(), s: Session }), { id: sessionId, s: input }, async (user, p) => {
    if (p.id) return updateSession(user, p.id, p.s);
    if ((await sessionCount(user)) >= MAX_SESSIONS) return "too_many";
    await addSession(user, p.s);
  });
}

export async function saveTaskAction(taskId: string | null, input: z.input<typeof Task>): Promise<PlannerResult> {
  return change(z.object({ id: id.nullable(), t: Task }), { id: taskId, t: input }, async (user, p) => {
    if (!near(p.t.day)) return "invalid";
    if (p.id) return updateTask(user, p.id, p.t);
    return (await addTasks(user, [p.t])) || "too_many";
  });
}

const Ref = z.object({ kind: z.enum(["session", "task"]), id });
type Ref = z.infer<typeof Ref>;

/** Moves a session to another weekday (every week), or a task to another day. */
export async function moveItemAction(ref: Ref, to: { weekday: number; day: string; startMin: number | null }): Promise<PlannerResult> {
  return change(z.object({ ref: Ref, to: z.object({ weekday, day, startMin: startMin.nullable() }) }), { ref, to }, (user, p) => {
    if (p.ref.kind === "session") return updateSession(user, p.ref.id, { weekday: p.to.weekday, ...(p.to.startMin === null ? {} : { startMin: p.to.startMin }) });
    return near(p.to.day) ? updateTask(user, p.ref.id, { day: p.to.day, startMin: p.to.startMin }) : Promise.resolve("invalid");
  });
}

export async function deleteItemAction(ref: Ref): Promise<PlannerResult> {
  return change(Ref, ref, (user, r) => (r.kind === "session" ? deleteSession(user, r.id) : deleteTask(user, r.id)));
}
export async function undeleteItemAction(itemId: string): Promise<PlannerResult> {
  return change(id, itemId, (user, x) => restorePlan(user, x));
}

/** Ticks or unticks something on a day from the last month up to today. */
export async function checkAction(ref: Ref, dayStr: string, done: boolean): Promise<PlannerResult> {
  return change(z.object({ ref: Ref, day, done: z.boolean() }), { ref, day: dayStr, done }, (user, p) => {
    const today = dhakaNow().day;
    if (p.ref.kind === "task") return setTaskDone(user, p.ref.id, p.done);
    if (p.day > today || p.day < addDays(today, -31)) return Promise.resolve("invalid");
    return setCheck(user, p.ref.id, p.day, p.done);
  });
}

/* ------------------------------------------------------------------ a routine built by itself */

const Setup = z.object({
  subjects: z.array(z.object({ name: text(60).min(1), subjectId: id.nullable() })).min(1).max(20),
  days: z.array(z.object({ weekday, startMin, minutes: z.number().int().min(MIN_MINUTES).max(12 * 60) })).min(1).max(7),
  session: z.number().int().min(MIN_MINUTES).max(180),
  breakMin: z.number().int().min(0).max(120),
});
export type RoutinePreview = { sessions: NewSession[]; weak: string[]; daysLeft: number | null };

/** The routine these choices give, for them to look at first. Nothing changes until they accept it. `until`: an exam date not kept yet; `draft`: the choices aren't kept either. */
export async function previewRoutineAction(input: z.input<typeof Setup>, lang: string, o: { until?: string; draft?: boolean } = {}): Promise<RoutinePreview | { error: string }> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const p = Setup.safeParse(input);
  if (!p.success || !isLocale(lang) || (o.until && !day.safeParse(o.until).success)) return { error: "invalid" };
  const [stats, plan] = await Promise.all([coachStats(user.id, lang), getPlan(user.id)]);
  const weak = stats.weak.filter((w) => p.data.subjects.some((s) => s.subjectId === w.subjectId)).map((w) => ({ subjectId: w.subjectId, chapterId: w.chapterId, name: w.chapter ?? w.subject, pct: w.pct }));
  const until = o.until ?? plan.targetDate;
  const left = until ? daysLeft(until, dhakaNow().day) : null;
  const sessions = buildWeek({ ...p.data, weak, daysLeft: left, words: plannerText(lang).build });
  if (!sessions.length) return { error: "empty" };
  if (!o.draft) await savePlan(user.id, { setup: p.data });
  return { sessions, weak: stats.weak.filter((w) => weak.some((x) => x.chapterId === w.chapterId && x.subjectId === w.subjectId)).map(topicName), daysLeft: left };
}

/** `keep`: the exam date and the choices that came with it, kept together with the routine. */
export async function acceptRoutineAction(list: z.input<typeof Session>[], keep?: { until?: string; setup: z.input<typeof Setup> }): Promise<PlannerResult> {
  const Keep = z.object({ until: day.optional(), setup: Setup }).optional();
  return change(z.object({ list: z.array(Session).min(1).max(MAX_SESSIONS), keep: Keep }), { list, keep }, async (user, p) => {
    const r = await replaceRoutine(user, p.list);
    if (p.keep) await savePlan(user, { setup: p.keep.setup, ...(p.keep.until && { targetDate: p.keep.until }) });
    return r;
  });
}
export async function restoreRoutineAction(at: string): Promise<PlannerResult> {
  return change(z.iso.datetime(), at, (user, x) => restoreRoutine(user, new Date(x)));
}

export async function plannerChoicesAction(lang: string): Promise<PlannerChoices | null> {
  const user = await me();
  return user && isLocale(lang) ? plannerChoices(user.id, lang) : null;
}

/* ------------------------------------------------------------------ missed, timer, reminder, coach */

/** Missed ones to the days they accepted; an empty list leaves them be. Either way they aren't asked about again. */
export async function placeMissedAction(list: { ref: Ref; from: string; day: string; startMin: number }[]): Promise<PlannerResult> {
  return change(z.array(z.object({ ref: Ref, from: day, day, startMin })).max(20), list, async (user, places) => {
    const today = dhakaNow().day;
    if (places.some((p) => p.day < today || !near(p.day))) return "invalid";
    const [sessions, tasks] = places.length ? await Promise.all([getSessions(user), getTasks(user, addDays(today, -31), today)]) : [[], []];
    const fresh: NewTask[] = [];
    for (const p of places) {
      const s = p.ref.kind === "session" ? sessions.find((x) => x.id === p.ref.id) : undefined;
      if (s) fresh.push({ activity: s.activity, subjectId: s.subjectId, chapterId: s.chapterId, courseId: s.courseId, note: s.note, minutes: s.minutes, title: s.subject, day: p.day, startMin: p.startMin, source: "moved", movedFrom: `${s.id}|${p.from}` });
      else if (tasks.some((x) => x.id === p.ref.id)) await updateTask(user, p.ref.id, { day: p.day, startMin: p.startMin });
    }
    if (!(await addTasks(user, fresh))) return "too_many";
    await savePlan(user, { missedUntil: addDays(today, -1) });
  });
}

/** Time from the focus timer; what it was for is ticked when the stretch was finished. */
export async function focusAction(input: { seconds: number; label: string | null; ref: Ref | null; day: string; finished: boolean }): Promise<PlannerResult> {
  const Focus = z.object({ seconds: z.number().int().min(FOCUS_MIN).max(FOCUS_MAX), label: text(200).nullable(), ref: Ref.nullable(), day, finished: z.boolean() });
  return change(Focus, input, async (user, p) => {
    const today = dhakaNow().day;
    if (p.day !== today && p.day !== addDays(today, -1)) return "invalid";
    if (!(await addFocus(user, p.day, p.seconds, p.label))) return "too_many";
    if (p.finished && p.ref) await (p.ref.kind === "task" ? setTaskDone(user, p.ref.id, true) : setCheck(user, p.ref.id, p.day, true));
  });
}

export async function remindAction(before: number | null): Promise<PlannerResult> {
  return change(z.union([z.literal(0), z.literal(10), z.literal(30), z.null()]), before, (user, remindMin) => savePlan(user, { remindMin }));
}

/** The coach's plan into the routine, each task on its day at a free time. */
export async function planToRoutineAction(batch: string): Promise<PlannerResult & { n?: number }> {
  let n = 0;
  const r = await change(id, batch, async (user, b) => {
    n = await planTasks(user, b);
    return n > 0;
  });
  return { ...r, n };
}

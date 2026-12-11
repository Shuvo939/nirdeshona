"use server";

import { z } from "zod";

import { ActionError, actionUser } from "@/lib/auth/action";
import { addSession, deleteSession, replaceRoutine, savePlan, sessionCount, setCheck, updateSession } from "@/lib/study/planner";
import { buildRoutine, DAY_MINUTES, dhakaNow, MAX_MINUTES, MAX_SESSIONS, MIN_MINUTES, weekOf } from "@/lib/study/planner-rules";

/*
 * Study planner actions: every row belongs to the signed-in member and every query is scoped to
 * their id, so no other checks are needed. Members change only their own plan (no activity log).
 */

type Result = { ok?: true; error?: string };

async function me() {
  try {
    return await actionUser("student");
  } catch (e) {
    if (e instanceof ActionError) return null;
    throw e;
  }
}

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const text = (max: number) => z.string().trim().max(max);

const Plan = z.object({
  title: text(80).transform((s) => s || null),
  targetDate: z.union([z.literal(""), day]).transform((s) => s || null),
});

export async function savePlanAction(input: { title: string; targetDate: string }): Promise<Result> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const p = Plan.safeParse(input);
  if (!p.success) return { error: "invalid" };
  await savePlan(user.id, p.data.title, p.data.targetDate);
  return { ok: true };
}

const Session = z
  .object({
    weekday: z.number().int().min(0).max(6),
    startMin: z.number().int().min(0).max(DAY_MINUTES - 1),
    minutes: z.number().int().min(MIN_MINUTES).max(MAX_MINUTES),
    subject: text(60).min(1),
    note: text(200).transform((s) => s || null),
  })
  .refine((s) => s.startMin + s.minutes <= DAY_MINUTES);

export async function saveSessionAction(id: string | null, input: z.input<typeof Session>): Promise<Result> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const s = Session.safeParse(input);
  if (!s.success) return { error: "invalid" };
  if (id) {
    if (!z.uuid().safeParse(id).success) return { error: "invalid" };
    return (await updateSession(user.id, id, s.data)) ? { ok: true } : { error: "not_found" };
  }
  if ((await sessionCount(user.id)) >= MAX_SESSIONS) return { error: "too_many" };
  await addSession(user.id, s.data);
  return { ok: true };
}

export async function deleteSessionAction(id: string): Promise<Result> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!z.uuid().safeParse(id).success) return { error: "invalid" };
  await deleteSession(user.id, id);
  return { ok: true };
}

const Auto = z.object({
  subjects: z.array(text(60)).max(20),
  weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  startMin: z.number().int().min(0).max(DAY_MINUTES - 1),
  minutes: z.number().int().min(MIN_MINUTES).max(MAX_MINUTES),
  perDay: z.number().int().min(1).max(8),
  breakMin: z.number().int().min(0).max(120),
});

export async function autoRoutineAction(input: z.input<typeof Auto>): Promise<Result> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  const a = Auto.safeParse(input);
  if (!a.success) return { error: "invalid" };
  const list = buildRoutine(a.data);
  if (!list.length) return { error: "empty" };
  await replaceRoutine(user.id, list);
  return { ok: true };
}

export async function checkAction(sessionId: string, dayStr: string, done: boolean): Promise<Result> {
  const user = await me();
  if (!user) return { error: "unauthorized" };
  if (!z.uuid().safeParse(sessionId).success || !day.safeParse(dayStr).success) return { error: "invalid" };
  // Only days of this week up to today can be ticked.
  const today = dhakaNow().day;
  if (dayStr > today || dayStr < weekOf(today)[0].day) return { error: "invalid" };
  return (await setCheck(user.id, sessionId, dayStr, done)) ? { ok: true } : { error: "not_found" };
}

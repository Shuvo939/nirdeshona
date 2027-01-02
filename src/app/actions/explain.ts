"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, ActionError, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { approveExplanations, explainRun, goOnExplaining, rejectExplanations } from "@/lib/exam/explain";
import { forgetSettings, setting, SETTINGS } from "@/lib/settings";

/* Explanations made by AI (lib/exam/explain): platform staff read and approve them, the owner says how many. */

const PAGE = "/[lang]/admin/questions/explanations";
const Ids = z.array(z.uuid()).min(1).max(100);

async function staff() {
  const user = await actionUser("teacher");
  if (user.instructorOnly) throw new ActionError("forbidden");
  return user;
}

async function put(ids: string[], what: "approve" | "reject" | "go-on", run: (ids: string[], userId: string) => Promise<number>): Promise<ActionState> {
  const user = await staff();
  const p = Ids.safeParse(ids);
  if (!p.success) return { error: "Nothing chosen" };
  const n = await run(p.data, user.id);
  if (n) await logActivity(user.id, `question.explanation.${what}`, p.data.length === 1 ? { type: "question", id: p.data[0]! } : undefined, { n });
  revalidatePath(PAGE, "page");
  return n ? { ok: true } : { error: "Nothing was changed: the question or its explanation is not as it was. Reload the page." };
}

export const approveExplanationsAction = async (ids: string[], text?: string): Promise<ActionState> => {
  const t = z.string().trim().min(10).max(3000).optional().safeParse(text);
  if (!t.success) return { error: "An explanation is 10 to 3,000 letters long" };
  return put(ids, "approve", (l, by) => approveExplanations(l, by, t.data));
};
export const rejectExplanationsAction = async (ids: string[]): Promise<ActionState> => put(ids, "reject", rejectExplanations);
export const goOnExplainingAction = async (ids: string[]): Promise<ActionState> => put(ids, "go-on", goOnExplaining);

export async function explainToAction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const key = "questions.explainTo";
  const { min, max } = SETTINGS[key];
  const p = z.coerce.number().int().min(min).max(max).safeParse(form.get("to"));
  if (!p.success) return { fieldErrors: { to: `a whole number from ${min} to ${max}` } };
  const from = await setting(key);
  await db.insert(siteSettings).values({ key, value: p.data, updatedBy: me.id }).onConflictDoUpdate({ target: siteSettings.key, set: { value: p.data, updatedBy: me.id, updatedAt: new Date() } });
  forgetSettings();
  await logActivity(me.id, "question.explanation.target", { type: "settings", id: key }, { from, to: p.data });
  revalidatePath(PAGE, "page");
  return { ok: true };
}

/** A turn now, without waiting for the 3-hourly run. */
export async function explainNowAction(): Promise<ActionState> {
  await actionUser("super_admin");
  await explainRun();
  revalidatePath(PAGE, "page");
  return { ok: true };
}

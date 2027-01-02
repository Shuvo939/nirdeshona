"use server";

import { and, eq, gt, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { notify } from "@/lib/community/notify";
import { addCredits, giveBack } from "@/lib/credits";
import { findPeople } from "@/lib/credits/admin";
import { ACTION_KEYS, ACTIONS } from "@/lib/credits/rules";
import { db } from "@/lib/db";
import { creditPrices, plans } from "@/lib/db/schema";

const amount = z.coerce.number().int().min(0).max(100_000);
const Settings = z.object({ free: amount, pro: amount, trial: amount, when: z.enum(["next", "now"]) });

/**
 * Monthly credits (one number for every Pro plan), the trial's, and what each job costs. Credits count
 * from each person's next period; "now" also tops up running periods. Nobody loses credits they have.
 */
export async function saveCreditSettings(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const v = Settings.safeParse(Object.fromEntries(form));
  if (!v.success) return { fieldErrors: fieldErrors(v.error.issues) };
  const prices: { action: string; credits: number }[] = [];
  for (const k of ACTION_KEYS) {
    const n = Number(form.get(`p:${k}`));
    if (!Number.isInteger(n) || n < 1 || n > 1000) return { fieldErrors: { [ACTIONS[k].en]: "a whole number from 1 to 1000" } };
    prices.push({ action: k, credits: n });
  }
  const { free, pro, trial, when } = v.data;
  const now = new Date();
  const from = (credits: number) => (when === "now" ? { creditsNow: credits, creditsNowAt: now } : {});
  await db.transaction(async (tx) => {
    await tx.update(plans).set({ credits: free, updatedAt: now, ...from(free) }).where(eq(plans.interval, "free"));
    await tx.update(plans).set({ credits: pro, trialCredits: trial, updatedAt: now, ...from(pro) }).where(and(ne(plans.interval, "free"), gt(plans.priceBdt, 0)));
    await tx
      .insert(creditPrices)
      .values(prices)
      .onConflictDoUpdate({ target: creditPrices.action, set: { credits: sql`excluded.credits`, updatedAt: now } });
  });
  await logActivity(me.id, "credits.settings", { type: "plan", id: "credits" }, { free, pro, trial, when, prices: Object.fromEntries(prices.map((p) => [p.action, p.credits])) });
  revalidatePath("/[lang]/admin/credits", "page");
  revalidatePath("/[lang]/pricing", "page");
  return { ok: true };
}

const Gift = z.object({
  people: z.string().trim().min(1, "Who gets them?").max(10_000),
  amount: z.coerce.number().int().min(1).max(100_000),
  days: z.coerce.number().int().min(0).max(3650), // 0 = no end
  reason: z.string().trim().min(3, "Say why").max(300),
});

/** Gift credits to one person or many, with a reason. Nothing is given if any name isn't found. */
export async function giftCredits(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const v = Gift.safeParse(Object.fromEntries(form));
  if (!v.success) return { fieldErrors: fieldErrors(v.error.issues) };
  const { found, missing } = await findPeople(v.data.people.split(/[\s,;]+/));
  if (missing.length) return { fieldErrors: { people: `Not found: ${missing.slice(0, 10).join(", ")}` } };
  for (const p of found) {
    await addCredits(p.id, { amount: v.data.amount, source: "gift", days: v.data.days || null, by: me.id, note: v.data.reason });
    await logActivity(me.id, "credits.gift", { type: "user", id: p.id }, { amount: v.data.amount, days: v.data.days, reason: v.data.reason });
    await notify(p.id, { kind: "system", title: "আপনি AI ক্রেডিট পেয়েছেন", body: `${v.data.amount.toLocaleString("bn-BD")} ক্রেডিট যোগ হয়েছে।`, href: "/account?tab=usage", email: { title: "You got AI credits", body: `${v.data.amount} credits were added to your account.` } });
  }
  revalidatePath("/[lang]/admin/credits", "page");
  revalidatePath("/[lang]/admin/users/[id]", "page");
  return { ok: true };
}

/** A use that should not have been taken goes back to its owner, once; they are told. */
export async function giveBackUse(chargeId: string): Promise<ActionState> {
  const me = await actionUser("super_admin");
  if (!z.uuid().safeParse(chargeId).success) return { error: "Not found" };
  const r = await giveBack(chargeId);
  if (!r.credits) return { error: "Nothing left to give back" };
  await logActivity(me.id, "credits.back", { type: "user", id: r.userId }, { charge: chargeId, credits: r.credits });
  await notify(r.userId, { kind: "system", title: "ক্রেডিট ফেরত এসেছে", body: `${r.credits.toLocaleString("bn-BD")} ক্রেডিট আপনার হিসাবে ফেরত দেওয়া হয়েছে।`, href: "/account?tab=usage", email: { title: "Credits given back", body: `${r.credits} credits were returned to your account.` } });
  revalidatePath("/[lang]/admin/credits", "page");
  return { ok: true };
}

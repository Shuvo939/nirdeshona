"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { getSessionUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { creditPacks, siteTexts } from "@/lib/db/schema";
import { rateLimited } from "@/lib/edge";
import { approvePurchase, cancelPurchase, MAX_QTY, rejectPurchase, requestPurchase } from "@/lib/purchases";

const Id = z.uuid();
const Ask = z.object({
  planId: z.uuid().nullable(),
  courses: z.array(z.uuid()).max(20).optional(),
  packageId: z.uuid().nullable().optional(),
  packs: z.array(z.object({ id: z.uuid(), qty: z.number().int().min(0).max(MAX_QTY) })).max(20),
  note: z.string().max(300).optional(),
  back: z.string().max(300).nullable().optional(),
});

/** Ask to buy a plan, credit packs, courses or a package. "login" when signed out, so the page can send them to sign in. */
export async function askToBuy(input: z.input<typeof Ask>): Promise<ActionState> {
  const me = await getSessionUser();
  if (!me) return { error: "login" };
  const v = Ask.safeParse(input);
  if (!v.success) return { error: "invalid" };
  if (await rateLimited("strict", `buy:${me.id}`)) return { error: "slow_down" };
  const r = await requestPurchase(me.id, { planId: v.data.planId, packs: v.data.packs, courses: v.data.courses, packageId: v.data.packageId }, { note: v.data.note, back: v.data.back });
  if ("error" in r) return { error: r.error };
  revalidatePath("/[lang]/account", "page");
  return { ok: true, id: r.id };
}

export async function cancelMyPurchase(id: string): Promise<ActionState> {
  const me = await actionUser("student");
  if (!Id.safeParse(id).success || !(await cancelPurchase(id, me.id))) return { error: "not_found" };
  revalidatePath("/[lang]/account", "page");
  return { ok: true };
}

/* ------------------------------------------------------------- owners */

export async function approvePurchaseAction(id: string): Promise<ActionState> {
  const me = await actionUser("super_admin");
  if (!Id.safeParse(id).success || !(await approvePurchase(id, me.id))) return { error: "Already decided, or gone." };
  await logActivity(me.id, "purchase.approve", { type: "purchase", id });
  revalidatePath("/[lang]/admin/purchases", "page");
  return { ok: true };
}

export async function rejectPurchaseAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const id = String(form.get("id") ?? "");
  const reason = String(form.get("reason") ?? "").trim().slice(0, 300);
  if (reason.length < 3) return { fieldErrors: { reason: "Say why; the buyer sees it" } };
  if (!Id.safeParse(id).success || !(await rejectPurchase(id, me.id, reason))) return { error: "Already decided, or gone." };
  await logActivity(me.id, "purchase.reject", { type: "purchase", id }, { reason });
  revalidatePath("/[lang]/admin/purchases", "page");
  return { ok: true };
}

/** How to pay, in the owner's words. Empty: buyers are sent to the contact page instead. */
export async function savePaymentHow(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const text = (k: string) => String(form.get(k) ?? "").trim().slice(0, 2000);
  const v = { bn: text("bn"), en: text("en"), updatedAt: new Date() };
  await db.insert(siteTexts).values({ key: "payment.how", ...v }).onConflictDoUpdate({ target: siteTexts.key, set: v });
  await logActivity(me.id, "payment.instructions", { type: "setting", id: "payment.how" });
  revalidatePath("/[lang]/pricing", "page");
  revalidatePath("/[lang]/admin/purchases", "page");
  return { ok: true };
}

const Pack = z.object({
  id: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  nameBn: z.string().trim().min(1).max(60),
  nameEn: z.string().trim().min(1).max(60),
  credits: z.coerce.number().int().min(1).max(1_000_000),
  priceBdt: z.coerce.number().int().min(1).max(1_000_000),
  days: z.coerce.number().int().min(1).max(3650),
  sort: z.coerce.number().int().min(0).max(1000).default(0),
  active: z.string().optional(),
});

/** Make or change a pack. What people already bought or asked for keeps its own numbers. */
export async function savePack(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const v = Pack.safeParse(Object.fromEntries(form));
  if (!v.success) return { fieldErrors: fieldErrors(v.error.issues) };
  const { id, active, ...rest } = v.data;
  const values = { ...rest, active: active === "on", updatedAt: sql`now()` };
  const [row] = id ? await db.update(creditPacks).set(values).where(eq(creditPacks.id, id)).returning({ id: creditPacks.id }) : await db.insert(creditPacks).values(values).returning({ id: creditPacks.id });
  if (!row) return { error: "not_found" };
  await logActivity(me.id, "credits.pack", { type: "pack", id: row.id }, { credits: rest.credits, priceBdt: rest.priceBdt, active: values.active });
  revalidatePath("/[lang]/admin/credits", "page");
  revalidatePath("/[lang]/pricing", "page");
  return { ok: true };
}

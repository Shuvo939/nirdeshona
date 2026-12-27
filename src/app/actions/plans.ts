"use server";

import { and, desc, eq, gt, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { getSessionUser } from "@/lib/auth/session";
import { addCredits } from "@/lib/credits";
import { db } from "@/lib/db";
import { creditGrants, planFeatures, plans, subscriptions } from "@/lib/db/schema";
import { FEATURE_KEYS, isFeature } from "@/lib/plans/features";
import { tooLong } from "@/lib/plans/price";

const Id = z.uuid();
const DAY = 86_400_000;

const PlanInput = z.object({
  id: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/, "2–40 letters, digits or dashes"),
  nameBn: z.string().trim().min(1).max(60),
  nameEn: z.string().trim().min(1).max(60),
  descriptionBn: z.string().trim().max(400).optional(),
  descriptionEn: z.string().trim().max(400).optional(),
  priceBdt: z.coerce.number().int().min(0).max(1_000_000),
  interval: z.enum(["free", "month", "year", "lifetime"]),
  intervalCount: z.coerce.number().int().min(1).max(12).default(1),
  compareBdt: z.coerce.number().int().min(0).max(1_000_000).optional().or(z.literal("").transform(() => undefined)),
  trialDays: z.coerce.number().int().min(0).max(365),
  sort: z.coerce.number().int().min(0).max(1000),
  active: z.string().optional(),
  featured: z.string().optional(),
});

/**
 * Create or edit a plan. Each feature comes as `f:<key>` = "default" (built-in free limit),
 * "unlimited", "off", or a number per the feature's period.
 */
export async function savePlan(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const parsed = PlanInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id, active, featured, ...v } = parsed.data;
  const values = {
    ...v,
    compareBdt: v.compareBdt || null,
    descriptionBn: v.descriptionBn || null,
    descriptionEn: v.descriptionEn || null,
    active: active === "on",
    featured: featured === "on",
    updatedAt: new Date(),
  };
  // An older, longer plan can still be edited while it stays switched off.
  if (tooLong(v) && (!id || active === "on")) return { fieldErrors: { intervalCount: "A plan can run for one year at most" } };
  const [clash] = await db.select({ id: plans.id }).from(plans).where(eq(plans.slug, v.slug));
  if (clash && clash.id !== id) return { fieldErrors: { slug: "This slug is taken" } };
  let planId = id;
  if (planId) await db.update(plans).set(values).where(eq(plans.id, planId));
  else {
    // Every Pro plan has the same credits (Admin → AI credits).
    const [pro] = v.priceBdt > 0 ? await db.select({ credits: plans.credits, trialCredits: plans.trialCredits }).from(plans).where(gt(plans.priceBdt, 0)).orderBy(desc(plans.active)).limit(1) : [];
    [{ id: planId }] = await db.insert(plans).values({ ...values, ...pro }).returning({ id: plans.id });
  }

  const rows: { planId: string; feature: string; limit: number | null }[] = [];
  for (const k of FEATURE_KEYS) {
    const raw = String(form.get(`f:${k}`) ?? "default");
    if (raw === "default") continue;
    const limit = raw === "unlimited" ? null : raw === "off" ? 0 : Math.max(0, Math.min(1_000_000, Math.floor(Number(raw))));
    if (raw !== "unlimited" && raw !== "off" && !Number.isFinite(Number(raw))) return { fieldErrors: { [`f:${k}`]: "Number, unlimited or off" } };
    rows.push({ planId: planId!, feature: k, limit });
  }
  await db.delete(planFeatures).where(eq(planFeatures.planId, planId!));
  if (rows.length) await db.insert(planFeatures).values(rows);
  await logActivity(me.id, id ? "plan.update" : "plan.create", { type: "plan", id: planId! }, { slug: v.slug });
  revalidatePath("/[lang]/admin/plans", "page");
  revalidatePath("/[lang]/pricing", "page");
  return { ok: true, id: planId! };
}

const Grant = z.object({
  userId: z.string().min(1),
  planId: z.uuid(),
  source: z.enum(["admin", "scholarship", "trial"]),
  days: z.coerce.number().int().min(0).max(3650), // 0 = no end date
  note: z.string().trim().max(300).optional(),
});

/** Give a user a plan by hand (until payments exist). Their other running plans end now. */
export async function grantPlan(input: z.input<typeof Grant>): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const g = Grant.safeParse(input);
  if (!g.success) return { error: "invalid" };
  const now = new Date();
  await db
    .update(subscriptions)
    .set({ status: "canceled", canceledAt: now, endsAt: now })
    .where(and(eq(subscriptions.userId, g.data.userId), inArray(subscriptions.status, ["active", "trialing"])));
  await db.insert(subscriptions).values({
    userId: g.data.userId,
    planId: g.data.planId,
    source: g.data.source,
    status: g.data.source === "trial" ? "trialing" : "active",
    startsAt: now,
    endsAt: g.data.days ? new Date(now.getTime() + g.data.days * DAY) : null,
    grantedBy: me.id,
    note: g.data.note || null,
  });
  await logActivity(me.id, "plan.grant", { type: "user", id: g.data.userId }, { planId: g.data.planId, source: g.data.source, days: g.data.days });
  revalidatePath("/[lang]/admin/users/[id]", "page");
  return { ok: true };
}

export async function cancelSubscription(id: string): Promise<ActionState> {
  const me = await actionUser("super_admin");
  if (!Id.safeParse(id).success) return { error: "invalid" };
  const now = new Date();
  const [row] = await db
    .update(subscriptions)
    .set({ status: "canceled", canceledAt: now, endsAt: now })
    .where(and(eq(subscriptions.id, id), inArray(subscriptions.status, ["active", "trialing"])))
    .returning({ userId: subscriptions.userId });
  if (!row) return { error: "not_found" };
  await logActivity(me.id, "plan.cancel", { type: "user", id: row.userId }, { subscription: id });
  revalidatePath("/[lang]/admin/users/[id]", "page");
  return { ok: true };
}

const Credit = z.object({
  userId: z.string().min(1),
  feature: z.string().refine((f) => f === "ai" || isFeature(f)),
  amount: z.coerce.number().int().min(1).max(100_000),
  days: z.coerce.number().int().min(0).max(3650),
  note: z.string().trim().max(300).optional(),
});

/** AI credits (feature "ai"), or extra uses of one plan feature. */
export async function grantCredits(input: z.input<typeof Credit>): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const c = Credit.safeParse(input);
  if (!c.success) return { error: "invalid" };
  if (c.data.feature === "ai") await addCredits(c.data.userId, { amount: c.data.amount, source: "gift", days: c.data.days || null, by: me.id, note: c.data.note });
  else await db.insert(creditGrants).values({
    userId: c.data.userId,
    feature: c.data.feature,
    amount: c.data.amount,
    remaining: c.data.amount,
    expiresAt: c.data.days ? new Date(Date.now() + c.data.days * DAY) : null,
    grantedBy: me.id,
    note: c.data.note || null,
  });
  await logActivity(me.id, "credits.grant", { type: "user", id: c.data.userId }, { feature: c.data.feature, amount: c.data.amount });
  revalidatePath("/[lang]/admin/users/[id]", "page");
  return { ok: true };
}

/**
 * A member starts the free trial of a paid plan: once per account, never on top of a running
 * plan. Returns "login" when signed out so the page can send them to sign in.
 */
export async function startTrial(planId: string): Promise<ActionState> {
  const me = await getSessionUser();
  if (!me) return { error: "login" };
  if (!Id.safeParse(planId).success) return { error: "invalid" };
  const [plan] = await db.select().from(plans).where(and(eq(plans.id, planId), eq(plans.active, true)));
  if (!plan || plan.interval === "free" || plan.trialDays <= 0) return { error: "invalid" };
  const mine = await db
    .select({ source: subscriptions.source, status: subscriptions.status, endsAt: subscriptions.endsAt })
    .from(subscriptions)
    .where(eq(subscriptions.userId, me.id));
  if (mine.some((s) => s.source === "trial")) return { error: "used" };
  const now = new Date();
  if (mine.some((s) => (s.status === "active" || s.status === "trialing") && (!s.endsAt || s.endsAt > now))) return { error: "running" };
  await db.insert(subscriptions).values({
    userId: me.id,
    planId,
    source: "trial",
    status: "trialing",
    startsAt: now,
    endsAt: new Date(now.getTime() + plan.trialDays * DAY),
    note: "self-serve trial",
  });
  await logActivity(me.id, "plan.trial", { type: "plan", id: planId }, { days: plan.trialDays });
  revalidatePath("/[lang]/dashboard/plan", "page");
  return { ok: true };
}

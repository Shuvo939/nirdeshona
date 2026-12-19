import "server-only";

import { and, asc, desc, eq, gt, inArray, isNull, lte, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { creditGrants, planFeatures, plans, subscriptions, usageCounters } from "@/lib/db/schema";

import { FEATURES, FEATURE_KEYS, periodKey, type Feature } from "./features";

export * from "./features";

type PlanRow = typeof plans.$inferSelect;
type SubRow = typeof subscriptions.$inferSelect;

/** The user's plan now: the best active (or trialing) subscription in its dates, else Free. */
export async function activePlan(userId: string): Promise<{ plan: PlanRow | null; sub: SubRow | null }> {
  const now = new Date();
  const [row] = await db
    .select({ plan: plans, sub: subscriptions })
    .from(subscriptions)
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(
      and(
        eq(subscriptions.userId, userId),
        inArray(subscriptions.status, ["active", "trialing"]),
        lte(subscriptions.startsAt, now),
        or(isNull(subscriptions.endsAt), gt(subscriptions.endsAt, now)),
      ),
    )
    .orderBy(desc(plans.sort), desc(subscriptions.createdAt))
    .limit(1);
  if (row) return row;
  const [free] = await db.select().from(plans).where(eq(plans.slug, "free"));
  return { plan: free ?? null, sub: null };
}

/** Feature limits of a plan (missing rows fall back to the built-in free limits). */
export async function planLimits(planId: string | null): Promise<Record<Feature, number | null>> {
  const rows = planId ? await db.select().from(planFeatures).where(eq(planFeatures.planId, planId)) : [];
  const out = {} as Record<Feature, number | null>;
  for (const k of FEATURE_KEYS) {
    const r = rows.find((x) => x.feature === k);
    out[k] = r ? r.limit : FEATURES[k].free;
  }
  return out;
}

async function openCredits(userId: string, feature: Feature): Promise<number> {
  const [r] = await db
    .select({ n: sql<number>`coalesce(sum(${creditGrants.remaining}), 0)::int` })
    .from(creditGrants)
    .where(and(eq(creditGrants.userId, userId), eq(creditGrants.feature, feature), gt(creditGrants.remaining, 0), or(isNull(creditGrants.expiresAt), gt(creditGrants.expiresAt, new Date()))));
  return r?.n ?? 0;
}

async function usedNow(userId: string, feature: Feature): Promise<number> {
  const [r] = await db
    .select({ n: usageCounters.count })
    .from(usageCounters)
    .where(and(eq(usageCounters.userId, userId), eq(usageCounters.feature, feature), eq(usageCounters.period, periodKey(FEATURES[feature].period))));
  return r?.n ?? 0;
}

export type Entitlement = { feature: Feature; limit: number | null; used: number; credits: number; remaining: number | null; allowed: boolean };

/** For a usage meter (components/study/usage-meter): the limit, what is used and left, and the period. */
export async function usageFor(userId: string, feature: Feature) {
  const e = await entitlement(userId, feature);
  return { limit: e.limit === null ? null : e.limit + e.credits, used: e.used, remaining: e.remaining, period: FEATURES[feature].period };
}

/** What the user may still do with a feature this period (limit + credits − used). */
export async function entitlement(userId: string, feature: Feature): Promise<Entitlement> {
  const { plan } = await activePlan(userId);
  const limits = await planLimits(plan?.id ?? null);
  const [used, credits] = await Promise.all([usedNow(userId, feature), openCredits(userId, feature)]);
  const limit = limits[feature];
  const remaining = limit === null ? null : Math.max(0, limit - used) + credits;
  return { feature, limit, used, credits, remaining, allowed: remaining === null || remaining > 0 };
}

/** Every feature at once, for "My plan" and the admin user page. */
export async function entitlements(userId: string) {
  const { plan, sub } = await activePlan(userId);
  const limits = await planLimits(plan?.id ?? null);
  const [counters, credits] = await Promise.all([
    db.select().from(usageCounters).where(eq(usageCounters.userId, userId)),
    db
      .select({ feature: creditGrants.feature, n: sql<number>`sum(${creditGrants.remaining})::int` })
      .from(creditGrants)
      .where(and(eq(creditGrants.userId, userId), gt(creditGrants.remaining, 0), or(isNull(creditGrants.expiresAt), gt(creditGrants.expiresAt, new Date()))))
      .groupBy(creditGrants.feature),
  ]);
  const rows: Entitlement[] = FEATURE_KEYS.map((k) => {
    const used = counters.find((c) => c.feature === k && c.period === periodKey(FEATURES[k].period))?.count ?? 0;
    const cr = credits.find((c) => c.feature === k)?.n ?? 0;
    const limit = limits[k];
    const remaining = limit === null ? null : Math.max(0, limit - used) + cr;
    return { feature: k, limit, used, credits: cr, remaining, allowed: remaining === null || remaining > 0 };
  });
  return { plan, sub, rows };
}

/**
 * Count one use. Inside the plan limit it only bumps the counter; past it, one credit is spent.
 * Returns false (and counts nothing) when nothing is left. Call after the work succeeded, having
 * checked `entitlement(...).allowed` first.
 */
export async function recordUse(userId: string, feature: Feature): Promise<boolean> {
  const e = await entitlement(userId, feature);
  if (!e.allowed) return false;
  const period = periodKey(FEATURES[feature].period);
  if (e.limit === null || e.used < e.limit) {
    await db
      .insert(usageCounters)
      .values({ userId, feature, period, count: 1 })
      .onConflictDoUpdate({ target: [usageCounters.userId, usageCounters.feature, usageCounters.period], set: { count: sql`${usageCounters.count} + 1`, updatedAt: new Date() } });
    return true;
  }
  // Past the limit: spend the credit that expires first.
  const spent = await db.execute(sql`
    update credit_grants set remaining = remaining - 1
    where id = (
      select id from credit_grants
      where user_id = ${userId} and feature = ${feature} and remaining > 0 and (expires_at is null or expires_at > now())
      order by expires_at asc nulls last, created_at asc
      limit 1 for update skip locked
    )
    returning id`);
  return spent.length > 0;
}

/** Plans for the admin list and the public "plans" view. */
export async function listPlans(onlyActive = false) {
  const rows = await db
    .select()
    .from(plans)
    .where(onlyActive ? eq(plans.active, true) : undefined)
    .orderBy(asc(plans.sort), asc(plans.priceBdt));
  const feats = rows.length ? await db.select().from(planFeatures).where(inArray(planFeatures.planId, rows.map((r) => r.id))) : [];
  const subs = rows.length
    ? await db
        .select({ planId: subscriptions.planId, n: sql<number>`count(*)::int` })
        .from(subscriptions)
        .where(and(inArray(subscriptions.status, ["active", "trialing"]), or(isNull(subscriptions.endsAt), gt(subscriptions.endsAt, new Date()))))
        .groupBy(subscriptions.planId)
    : [];
  return rows.map((p) => ({ ...p, features: feats.filter((f) => f.planId === p.id), members: subs.find((s) => s.planId === p.id)?.n ?? 0 }));
}

/** A user's subscriptions and credit grants, newest first (admin user page, "My plan"). */
export async function planHistory(userId: string) {
  const [subs, credits] = await Promise.all([
    db
      .select({ sub: subscriptions, planName: plans.nameEn, planNameBn: plans.nameBn })
      .from(subscriptions)
      .innerJoin(plans, eq(plans.id, subscriptions.planId))
      .where(eq(subscriptions.userId, userId))
      .orderBy(desc(subscriptions.createdAt))
      .limit(50),
    db.select().from(creditGrants).where(eq(creditGrants.userId, userId)).orderBy(desc(creditGrants.createdAt)).limit(50),
  ]);
  return { subs, credits };
}

import "server-only";

import { and, asc, count, desc, eq, inArray, isNull, lt, sql } from "drizzle-orm";

import { notify } from "@/lib/community/notify";
import { addCredits } from "@/lib/credits";
import { db } from "@/lib/db";
import { creditPacks, plans, purchases, siteTexts, subscriptions, users } from "@/lib/db/schema";
import { activePlan } from "@/lib/plans";

import { itemsOf, newTerm, safeBack, totalOf, type Basket } from "./rules";

export * from "./rules";

/*
 * Buying plans and credit packs. A request is approved once (by an owner, later by a payment gateway
 * calling `approvePurchase`), and that hands over everything in it: the plan starts and the credits come.
 * Handing over can be repeated safely, so a crash in the middle is finished by the upkeep run.
 */

const DAY = 86_400_000;
const MAX_OPEN = 3;

export const activePacks = () => db.select().from(creditPacks).where(eq(creditPacks.active, true)).orderBy(asc(creditPacks.sort), asc(creditPacks.credits));
export const allPacks = () => db.select().from(creditPacks).orderBy(asc(creditPacks.sort), asc(creditPacks.credits));

/** The owners' words on how to pay; empty until they write them. */
export async function paymentHow(): Promise<{ bn: string; en: string }> {
  const [row] = await db.select().from(siteTexts).where(eq(siteTexts.key, "payment.how"));
  return { bn: row?.bn ?? "", en: row?.en ?? "" };
}

export async function requestPurchase(userId: string, basket: Basket, extra: { note?: string | null; back?: string | null } = {}): Promise<{ id: string } | { error: "invalid" | "too_many" }> {
  const [sold, packs, [open]] = await Promise.all([
    db.select().from(plans).where(eq(plans.active, true)),
    activePacks(),
    db.select({ n: count() }).from(purchases).where(and(eq(purchases.userId, userId), eq(purchases.status, "pending"))),
  ]);
  const items = itemsOf(basket, sold, packs);
  if (!items) return { error: "invalid" };
  if (open.n >= MAX_OPEN) return { error: "too_many" };
  const total = totalOf(items);
  const [row] = await db.insert(purchases).values({ userId, items, totalBdt: total, note: extra.note?.trim().slice(0, 300) || null, back: safeBack(extra.back) }).returning({ id: purchases.id });
  const owners = await db.select({ id: users.id }).from(users).where(eq(users.role, "super_admin"));
  for (const o of owners)
    await notify(o.id, { kind: "system", title: "নতুন কেনার অনুরোধ", body: `${items.map((i) => i.nameBn).join(", ")}: ৳${total.toLocaleString("bn-BD")}`, email: { title: "New purchase request", body: `${items.map((i) => i.nameEn).join(", ")}: BDT ${total}` } });
  return { id: row.id };
}

/** The money has come: hand over the plan and the credits, and tell the buyer. False when it was decided already. */
export async function approvePurchase(id: string, by: string | null): Promise<boolean> {
  const [p] = await db.update(purchases).set({ status: "approved", decidedBy: by, decidedAt: new Date() }).where(and(eq(purchases.id, id), eq(purchases.status, "pending"))).returning();
  if (!p) return false;
  await fulfil(p);
  return true;
}

async function fulfil(p: typeof purchases.$inferSelect) {
  const plan = p.items.find((i) => i.kind === "plan");
  if (plan) {
    const { sub } = await activePlan(p.userId);
    const mark = `purchase:${p.id}`;
    await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${mark}, 0))`);
      const [done] = await tx.select({ id: subscriptions.id }).from(subscriptions).where(and(eq(subscriptions.userId, p.userId), eq(subscriptions.note, mark)));
      if (done) return;
      const now = new Date();
      const term = newTerm(plan, sub, now);
      await tx.update(subscriptions).set({ status: "canceled", canceledAt: now, endsAt: now }).where(and(eq(subscriptions.userId, p.userId), inArray(subscriptions.status, ["active", "trialing"])));
      await tx.insert(subscriptions).values({ userId: p.userId, planId: plan.id, source: "payment", status: "active", startsAt: now, endsAt: new Date(now.getTime() + term.days * DAY), paidBdt: term.paidBdt, grantedBy: p.decidedBy, note: mark });
    });
  }
  for (const i of p.items) if (i.kind === "pack") for (let k = 0; k < i.qty; k++) await addCredits(p.userId, { amount: i.credits, source: "pack", days: i.days, by: p.decidedBy, once: `pack:${p.id}:${i.id}:${k}` });
  const [first] = await db.update(purchases).set({ fulfilledAt: new Date() }).where(and(eq(purchases.id, p.id), isNull(purchases.fulfilledAt))).returning({ id: purchases.id });
  if (!first) return;
  await notify(p.userId, {
    kind: "system",
    title: "আপনার কেনা চালু হয়েছে",
    body: p.items.map((i) => i.nameBn).join(", "),
    href: p.back ? p.back.replace(/^\/(bn|en)/, "") || "/" : "/account?tab=usage",
    email: { title: "Your purchase is active", body: `${p.items.map((i) => i.nameEn).join(", ")} is ready to use.` },
  });
}

export async function rejectPurchase(id: string, by: string, reason: string): Promise<boolean> {
  const [p] = await db.update(purchases).set({ status: "rejected", decidedBy: by, decidedAt: new Date(), reason }).where(and(eq(purchases.id, id), eq(purchases.status, "pending"))).returning({ userId: purchases.userId });
  if (!p) return false;
  await notify(p.userId, { kind: "system", title: "কেনার অনুরোধ বাতিল হয়েছে", body: reason, href: "/account?tab=usage", email: { title: "Your purchase request was declined", body: reason } });
  return true;
}

/** The buyer changes their mind while it waits. */
export async function cancelPurchase(id: string, userId: string): Promise<boolean> {
  const rows = await db.update(purchases).set({ status: "canceled", decidedAt: new Date() }).where(and(eq(purchases.id, id), eq(purchases.userId, userId), eq(purchases.status, "pending"))).returning({ id: purchases.id });
  return rows.length > 0;
}

export const myPurchases = (userId: string) => db.select().from(purchases).where(eq(purchases.userId, userId)).orderBy(desc(purchases.createdAt)).limit(20);

export async function pendingPurchases(): Promise<number> {
  const [r] = await db.select({ n: count() }).from(purchases).where(eq(purchases.status, "pending"));
  return r.n;
}

export async function purchaseList(status: "pending" | "decided", page: number, per = 20) {
  const rows = await db
    .select({ p: purchases, name: users.name, username: users.username, email: users.email })
    .from(purchases)
    .innerJoin(users, eq(users.id, purchases.userId))
    .where(status === "pending" ? eq(purchases.status, "pending") : inArray(purchases.status, ["approved", "rejected", "canceled"]))
    .orderBy(status === "pending" ? asc(purchases.createdAt) : desc(purchases.decidedAt))
    .limit(per + 1)
    .offset((page - 1) * per);
  return { rows: rows.slice(0, per), hasNext: rows.length > per };
}

/** Approved, but a crash stopped the handing over: finish it. */
export async function finishPurchases(): Promise<number> {
  const rows = await db.select().from(purchases).where(and(eq(purchases.status, "approved"), isNull(purchases.fulfilledAt), lt(purchases.decidedAt, new Date(Date.now() - 5 * 60_000)))).limit(20);
  for (const p of rows) await fulfil(p);
  return rows.length;
}

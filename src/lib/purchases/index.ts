import "server-only";

import { and, asc, count, desc, eq, gt, inArray, isNull, lt, or, sql } from "drizzle-orm";

import { notify } from "@/lib/community/notify";
import { addCredits } from "@/lib/credits";
import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { courseGrants, courses, creditPacks, enrollments, packages, plans, purchases, siteTexts, subscriptions, users } from "@/lib/db/schema";
import { activePlan } from "@/lib/plans";

import { accessEnd, itemsOf, newTerm, onSale, safeBack, totalOf, type Basket } from "./rules";

export * from "./rules";

/*
 * Buying plans, credit packs, courses and packages. A request is approved once (by an owner, later by a payment gateway
 * calling `approvePurchase`), and that hands over everything in it: the plan starts, the courses open and the credits come.
 * Handing over can be repeated safely, so a crash in the middle is finished by the upkeep run.
 */

const DAY = 86_400_000;
const MAX_OPEN = 3;

export const activePacks = () => db.select().from(creditPacks).where(eq(creditPacks.active, true)).orderBy(asc(creditPacks.sort), asc(creditPacks.credits));
export const allPacks = () => db.select().from(creditPacks).orderBy(asc(creditPacks.sort), asc(creditPacks.credits));

const courseShop = { id: courses.id, slug: courses.slug, title: courses.title, subtitle: courses.subtitle, category: courses.category, access: courses.access, status: courses.status, priceBdt: courses.priceBdt, compareBdt: courses.compareBdt, accessDays: courses.accessDays, accessUntil: courses.accessUntil };
/** Every published course with something to sell (Pro or mixed), priced or not. */
export const shopCourses = () => db.select(courseShop).from(courses).where(and(eq(courses.status, "published"), inArray(courses.access, ["pro", "mixed"]))).orderBy(desc(courses.featured), asc(courses.title));
export const allPackages = () => db.select().from(packages).orderBy(asc(packages.sort), asc(packages.createdAt));

/** What the shop shows: courses on sale, and switched-on packages whose courses are all there. */
export async function shelf() {
  const [list, packs] = await Promise.all([shopCourses(), allPackages()]);
  return { courses: list, packages: packs.filter((p) => p.active && onSale(p) && (p.courseIds.length > 0 || p.proDays > 0) && p.courseIds.every((id) => list.some((c) => c.id === id))) };
}

/** The owners' words on how to pay; empty until they write them. */
export async function paymentHow(): Promise<{ bn: string; en: string }> {
  const [row] = await db.select().from(siteTexts).where(eq(siteTexts.key, "payment.how"));
  return { bn: row?.bn ?? "", en: row?.en ?? "" };
}

export async function requestPurchase(userId: string, basket: Basket, extra: { note?: string | null; back?: string | null } = {}): Promise<{ id: string } | { error: "invalid" | "too_many" | "owned" }> {
  const [sold, packs, [open], shop] = await Promise.all([
    db.select().from(plans).where(eq(plans.active, true)),
    activePacks(),
    db.select({ n: count() }).from(purchases).where(and(eq(purchases.userId, userId), eq(purchases.status, "pending"))),
    basket.packageId || basket.courses?.length ? shelf() : { courses: [], packages: [] },
  ]);
  const items = itemsOf(basket, sold, packs, shop);
  if (!items) return { error: "invalid" };
  const single = items.filter((i) => i.kind === "course").map((i) => i.id);
  if (single.length) {
    // A course that is theirs for good is not sold to them again; one with an end can be made longer.
    const [had] = await db.select({ id: courseGrants.courseId }).from(courseGrants).where(and(eq(courseGrants.userId, userId), inArray(courseGrants.courseId, single), isNull(courseGrants.endsAt)));
    if (had) return { error: "owned" };
  }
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
  const bundle = p.items.find((i) => i.kind === "package");
  const single = p.items.find((i) => i.kind === "plan");
  const plan = single ? { id: single.id, price: single.price, days: single.days } : bundle?.pro ? { id: bundle.pro.planId, price: Math.max(1, bundle.pro.worth), days: bundle.pro.days } : null;
  if (plan) {
    const { sub } = await activePlan(p.userId);
    const mark = `purchase:${p.id}`;
    await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${mark}, 0))`);
      const [done] = await tx.select({ id: subscriptions.id }).from(subscriptions).where(and(eq(subscriptions.userId, p.userId), eq(subscriptions.note, mark)));
      if (done) return;
      const now = new Date();
      // Pro without an end (a gift) is already more than any term: leave it.
      if (sub && !sub.endsAt) return;
      const term = newTerm(plan, sub, now);
      // A longer gift is not cut short either; a trial simply gives way.
      const ends = new Date(Math.max(now.getTime() + term.days * DAY, sub && sub.source !== "trial" && !sub.paidBdt ? sub.endsAt!.getTime() : 0));
      await tx.update(subscriptions).set({ status: "canceled", canceledAt: now, endsAt: now }).where(and(eq(subscriptions.userId, p.userId), inArray(subscriptions.status, ["active", "trialing"])));
      await tx.insert(subscriptions).values({ userId: p.userId, planId: plan.id, source: "payment", status: "active", startsAt: now, endsAt: ends, paidBdt: term.paidBdt, grantedBy: p.decidedBy, note: mark });
    });
  }
  const opened = p.items.flatMap((i) => (i.kind === "course" ? [{ id: i.id, days: i.days, until: i.until }] : i.kind === "package" ? i.courses.map((c) => ({ id: c.id, days: i.days, until: i.until })) : []));
  if (opened.length)
    await db.transaction(async (tx) => {
      const [now1] = await tx.update(purchases).set({ coursesAt: new Date() }).where(and(eq(purchases.id, p.id), isNull(purchases.coursesAt))).returning({ at: purchases.coursesAt });
      if (!now1) return;
      const ids = opened.map((o) => o.id);
      const alive = new Set((await tx.select({ id: courses.id }).from(courses).where(inArray(courses.id, ids))).map((c) => c.id));
      const had = await tx.select({ id: courseGrants.courseId, endsAt: courseGrants.endsAt }).from(courseGrants).where(and(eq(courseGrants.userId, p.userId), inArray(courseGrants.courseId, ids))).for("update");
      for (const o of opened) {
        if (!alive.has(o.id)) continue;
        const endsAt = accessEnd(o, had.find((h) => h.id === o.id)?.endsAt, now1.at!);
        const v = { endsAt, source: "payment", grantedBy: p.decidedBy, note: `purchase:${p.id}` };
        await tx.insert(courseGrants).values({ userId: p.userId, courseId: o.id, ...v }).onConflictDoUpdate({ target: [courseGrants.userId, courseGrants.courseId], set: v });
        await tx.insert(enrollments).values({ userId: p.userId, courseId: o.id }).onConflictDoNothing();
      }
    });
  if (bundle?.credits) await addCredits(p.userId, { amount: bundle.credits, source: "pack", days: 365, by: p.decidedBy, once: `package:${p.id}` });
  for (const i of p.items) if (i.kind === "pack") for (let k = 0; k < i.qty; k++) await addCredits(p.userId, { amount: i.credits, source: "pack", days: i.days, by: p.decidedBy, once: `pack:${p.id}:${i.id}:${k}` });
  const [first] = await db.update(purchases).set({ fulfilledAt: new Date() }).where(and(eq(purchases.id, p.id), isNull(purchases.fulfilledAt))).returning({ id: purchases.id });
  if (!first) return;
  const slug = p.items.map((i) => (i.kind === "course" ? i.slug : i.kind === "package" ? i.courses[0]?.slug : null)).find(Boolean);
  await notify(p.userId, {
    kind: "system",
    title: "আপনার কেনা চালু হয়েছে",
    body: p.items.map((i) => i.nameBn).join(", "),
    href: p.back ? p.back.replace(/^\/(bn|en)/, "") || "/" : slug ? `/courses/${slug}` : "/account?tab=usage",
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

/** The courses this person bought or was given, with when each closes. */
export const myCourseAccess = (userId: string) =>
  db.select({ slug: courses.slug, title: courses.title, endsAt: courseGrants.endsAt }).from(courseGrants).innerJoin(courses, eq(courses.id, courseGrants.courseId)).where(and(eq(courseGrants.userId, userId), or(isNull(courseGrants.endsAt), gt(courseGrants.endsAt, new Date())))).orderBy(asc(courses.title));

export const myPurchases = (userId: string) => db.select().from(purchases).where(eq(purchases.userId, userId)).orderBy(desc(purchases.createdAt)).limit(20);

export async function pendingPurchases(): Promise<number> {
  const [r] = await db.select({ n: count() }).from(purchases).where(eq(purchases.status, "pending"));
  return r.n;
}

export async function purchaseList(status: "pending" | "decided", page: number, per = 20) {
  const rows = await db
    .select({ total: totalRows, p: purchases, name: users.name, username: users.username, email: users.email })
    .from(purchases)
    .innerJoin(users, eq(users.id, purchases.userId))
    .where(status === "pending" ? eq(purchases.status, "pending") : inArray(purchases.status, ["approved", "rejected", "canceled"]))
    .orderBy(status === "pending" ? asc(purchases.createdAt) : desc(purchases.decidedAt))
    .limit(per)
    .offset((page - 1) * per);
  return paged(rows, page, per);
}

/** Approved, but a crash stopped the handing over: finish it. */
export async function finishPurchases(): Promise<number> {
  const rows = await db.select().from(purchases).where(and(eq(purchases.status, "approved"), isNull(purchases.fulfilledAt), lt(purchases.decidedAt, new Date(Date.now() - 5 * 60_000)))).limit(20);
  for (const p of rows) await fulfil(p);
  return rows.length;
}

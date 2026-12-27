import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/community/notify", () => ({ notify: async () => {} }));

const DAY = 86_400_000;
const tag = `itest-buy-${Date.now()}`;

describe.runIf(process.env.ITEST)("purchases (local Postgres)", { timeout: 60_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let p: typeof import("./index");
  let c: typeof import("@/lib/credits");
  const people: string[] = [];
  const plan: Record<string, string> = {};
  let pack = "";

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    p = await import("./index");
    c = await import("@/lib/credits");
    for (const x of await db.select().from(s.plans)) plan[x.slug] = x.id;
    pack = (await p.activePacks()).find((x) => x.credits === 700)!.id;
  });
  afterAll(async () => {
    await db.delete(s.users).where(inArray(s.users.id, people));
  });
  async function person() {
    const id = `${tag}-${people.length}`;
    people.push(id);
    await db.insert(s.users).values({ id, name: "Buyer", email: `${id}@example.test` });
    return id;
  }
  const ask = async (id: string, planId: string | null, qty = 0) => {
    const r = await p.requestPurchase(id, { planId, packs: qty ? [{ id: pack, qty }] : [] }, { note: " trx 1 ", back: "/bn/study/pdf" });
    if ("error" in r) throw new Error(r.error);
    return r.id;
  };
  const running = async (id: string) => (await db.select().from(s.subscriptions).where(and(eq(s.subscriptions.userId, id), eq(s.subscriptions.status, "active"))));

  it("gives nothing until it is approved, then the plan and the packs together, once", async () => {
    const id = await person();
    const req = await ask(id, plan["pro-1m"], 2);
    expect(await running(id)).toHaveLength(0);
    expect((await c.creditBalance(id)).total).toBe(100);
    expect((await p.myPurchases(id))[0]).toMatchObject({ status: "pending", totalBdt: 149 + 198, note: "trx 1", back: "/bn/study/pdf" });
    const done = await Promise.all([p.approvePurchase(req, null), p.approvePurchase(req, null)]);
    expect(done.filter(Boolean)).toHaveLength(1);
    expect(await p.approvePurchase(req, null)).toBe(false);
    const subs = await running(id);
    expect(subs).toHaveLength(1);
    expect(subs[0]).toMatchObject({ planId: plan["pro-1m"], source: "payment", paidBdt: 149 });
    expect(await c.creditBalance(id)).toMatchObject({ plan: 1000, bought: 1400, total: 2400 });
    expect((await p.myPurchases(id))[0].fulfilledAt).not.toBeNull();
  });

  it("finishes one that a crash left half handed over, without giving anything twice", async () => {
    const id = await person();
    const req = await ask(id, plan["pro-1m"], 1);
    await p.approvePurchase(req, null);
    await db.update(s.purchases).set({ fulfilledAt: null, decidedAt: new Date(Date.now() - 10 * 60_000) }).where(eq(s.purchases.id, req));
    await p.finishPurchases();
    expect(await running(id)).toHaveLength(1);
    expect(await c.creditBalance(id)).toMatchObject({ plan: 1000, bought: 700 });
    expect((await p.myPurchases(id))[0].fulfilledAt).not.toBeNull();
  });

  it("sells packs without a plan, and they stay when the plan ends", async () => {
    const id = await person();
    await p.approvePurchase(await ask(id, null, 1), null);
    expect(await running(id)).toHaveLength(0);
    expect(await c.creditBalance(id)).toMatchObject({ plan: 100, bought: 700 });
    await p.approvePurchase(await ask(id, plan["pro-1m"]), null);
    expect(await c.creditBalance(id)).toMatchObject({ plan: 1000, bought: 700 });
    await db.update(s.subscriptions).set({ endsAt: new Date(Date.now() - 1000) }).where(eq(s.subscriptions.userId, id));
    expect((await c.creditBalance(id)).bought).toBe(700);
  });

  it("carries a running plan over by its worth, a trial by nothing", async () => {
    const id = await person();
    const now = Date.now();
    await db.insert(s.subscriptions).values({ userId: id, planId: plan["pro-1m"], source: "trial", status: "trialing", startsAt: new Date(now - DAY), endsAt: new Date(now + 13 * DAY) });
    await p.approvePurchase(await ask(id, plan["pro-1m"]), null);
    let [sub] = await running(id);
    expect(Math.round((sub.endsAt!.getTime() - sub.startsAt.getTime()) / DAY)).toBe(30);
    await db.update(s.subscriptions).set({ startsAt: new Date(now - 15 * DAY), endsAt: new Date(now + 15 * DAY) }).where(eq(s.subscriptions.id, sub.id));
    await p.approvePurchase(await ask(id, plan["pro-1y"]), null);
    [sub] = await running(id);
    // Half a month at 149 is worth about 74 taka: 18 days of the yearly plan, not 15 and not 30.
    expect(Math.round((sub.endsAt!.getTime() - sub.startsAt.getTime()) / DAY)).toBeGreaterThanOrEqual(365 + 17);
    expect(Math.round((sub.endsAt!.getTime() - sub.startsAt.getTime()) / DAY)).toBeLessThanOrEqual(365 + 18);
    expect(sub.paidBdt).toBeLessThanOrEqual(1499 + 75);
  });

  it("can be canceled by its buyer or declined, only while it waits", async () => {
    const id = await person();
    const a = await ask(id, null, 1);
    expect(await p.cancelPurchase(a, await person())).toBe(false);
    expect(await p.cancelPurchase(a, id)).toBe(true);
    expect(await p.approvePurchase(a, null)).toBe(false);
    const b = await ask(id, null, 1);
    expect(await p.rejectPurchase(b, id, "no payment")).toBe(true);
    expect(await p.approvePurchase(b, null)).toBe(false);
    expect((await c.creditBalance(id)).bought).toBe(0);
    for (let i = 0; i < 3; i++) await ask(id, null, 1);
    expect(await p.requestPurchase(id, { planId: null, packs: [{ id: pack, qty: 1 }] })).toEqual({ error: "too_many" });
    expect(await c.creditMismatches()).not.toContainEqual(expect.objectContaining({ userId: id }));
  });

  it("opens courses and starts Pro from one package, once, and leaves better access alone", async () => {
    const id = await person();
    const [a, b] = await db.insert(s.courses).values(["a", "b"].map((x) => ({ slug: `${tag}-${x}`, title: `Course ${x}`, status: "published" as const, access: "pro" as const, priceBdt: 500, accessDays: 365 }))).returning();
    const [box] = await db.insert(s.packages).values({ slug: `${tag}-box`, nameBn: "প্যাকেজ", nameEn: "Box", audience: "hsc", courseIds: [a!.id, b!.id], accessDays: 100, proDays: 90, credits: 50, priceBdt: 900, active: true }).returning();
    try {
      const buy = async (x: { courses?: string[]; packageId?: string }) => p.requestPurchase(id, { planId: null, packs: [], ...x });
      const left = async (course: string) => (await db.select().from(s.courseGrants).where(and(eq(s.courseGrants.userId, id), eq(s.courseGrants.courseId, course))))[0]?.endsAt;
      const days = (d: Date | null | undefined) => (d ? Math.round((d.getTime() - Date.now()) / DAY) : d);
      const { courseTier } = await import("@/lib/courses/access");
      // One course has access for good (a gift): the package must not put an end to it.
      await db.insert(s.courseGrants).values({ userId: id, courseId: b!.id });
      expect(await buy({ courses: [b!.id] })).toEqual({ error: "owned" });
      const r = await buy({ packageId: box!.id });
      if ("error" in r) throw new Error(r.error);
      expect(await courseTier(id, a!.id)).toBe("free");
      await Promise.all([p.approvePurchase(r.id, null), p.approvePurchase(r.id, null)]);
      expect(await courseTier(id, a!.id)).toBe("pro");
      expect(days(await left(a!.id))).toBe(100);
      expect(await left(b!.id)).toBeNull();
      const [sub] = await running(id);
      expect(days(sub.endsAt)).toBe(90);
      expect(sub.paidBdt).toBe(447);
      expect(await c.creditBalance(id)).toMatchObject({ plan: 1000, bought: 50 });
      // A crash right after: repeating it adds nothing.
      await db.update(s.purchases).set({ fulfilledAt: null, decidedAt: new Date(Date.now() - 10 * 60_000) }).where(eq(s.purchases.id, r.id));
      await p.finishPurchases();
      expect(days(await left(a!.id))).toBe(100);
      expect((await c.creditBalance(id)).bought).toBe(50);
      // Buying the course again adds its year to what is left.
      const again = await buy({ courses: [a!.id] });
      if ("error" in again) throw new Error(again.error);
      await p.approvePurchase(again.id, null);
      expect(days(await left(a!.id))).toBe(465);
      expect((await p.myCourseAccess(id)).map((x) => x.slug).sort()).toEqual([`${tag}-a`, `${tag}-b`]);
      expect(await db.select().from(s.enrollments).where(eq(s.enrollments.userId, id))).toHaveLength(2);
      // A package switched off, or one that lost a course, is not on the shelf.
      expect((await p.shelf()).packages.some((x) => x.id === box!.id)).toBe(true);
      await db.update(s.courses).set({ status: "draft" }).where(eq(s.courses.id, b!.id));
      expect((await p.shelf()).packages.some((x) => x.id === box!.id)).toBe(false);
      expect(await buy({ packageId: box!.id })).toEqual({ error: "invalid" });
    } finally {
      await db.delete(s.packages).where(eq(s.packages.id, box!.id));
      await db.delete(s.courses).where(inArray(s.courses.id, [a!.id, b!.id]));
    }
  });

  it("never cuts a gift of Pro short", async () => {
    const id = await person();
    await db.insert(s.subscriptions).values({ userId: id, planId: plan["pro-1m"], source: "admin", status: "active", startsAt: new Date(Date.now() - 60_000), endsAt: new Date(Date.now() + 200 * DAY) });
    await p.approvePurchase(await ask(id, plan["pro-1m"]), null);
    const [sub] = await running(id);
    expect(Math.round((sub.endsAt!.getTime() - Date.now()) / DAY)).toBe(200);
  });
});

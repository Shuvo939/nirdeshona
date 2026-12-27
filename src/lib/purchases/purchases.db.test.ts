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
});

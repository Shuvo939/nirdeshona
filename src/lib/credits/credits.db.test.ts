import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
const told = vi.hoisted(() => [] as string[]);
vi.mock("@/lib/community/notify", () => ({ notify: async (_: string, n: { email: { body: string } }) => void told.push(n.email.body) }));

const DAY = 86_400_000;

describe.runIf(process.env.ITEST)("AI credits (local Postgres)", () => {
  let c: typeof import("./index");
  let db: typeof import("@/lib/db")["db"];
  let s: typeof import("@/lib/db/schema");
  let o: typeof import("drizzle-orm");
  let pro: string;
  const made: string[] = [];
  let id = "";

  beforeAll(async () => {
    c = await import("./index");
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    o = await import("drizzle-orm");
    [{ id: pro }] = await db.insert(s.plans).values({ slug: `itest-pro-${Date.now()}`, nameBn: "t", nameEn: "t", priceBdt: 149, credits: 1000, trialCredits: 200, active: false, sort: 90 }).returning({ id: s.plans.id });
  });
  beforeEach(async () => {
    told.length = 0;
    id = `itest-credits-${Date.now()}-${made.length}`;
    made.push(id);
    await db.insert(s.users).values({ id, name: "Credits test", email: `${id}@example.invalid`, emailVerified: true });
  });
  afterAll(async () => {
    await db.delete(s.users).where(o.inArray(s.users.id, made));
    await db.delete(s.plans).where(o.eq(s.plans.id, pro));
  });

  const take = (key: string, action: import("./rules").Action = "tutor", more: object = {}) => c.takeCredits(id, { action, key, ...more });
  const total = async () => (await c.creditBalance(id)).total;
  const subscribe = async (v: { source?: "payment" | "trial"; from?: Date; days?: number } = {}) => {
    await db.update(s.subscriptions).set({ status: "canceled", endsAt: new Date() }).where(o.eq(s.subscriptions.userId, id));
    const from = v.from ?? new Date();
    await db.insert(s.subscriptions).values({ userId: id, planId: pro, source: v.source ?? "payment", startsAt: from, endsAt: new Date(from.getTime() + (v.days ?? 30) * DAY) });
  };
  /** The ledger's rows add up to what the grants have left, every balance follows from the one before, and none is below zero. */
  const sound = async () => {
    const rows = await db.select().from(s.creditLedger).where(o.eq(s.creditLedger.userId, id)).orderBy(s.creditLedger.seq);
    let b = 0;
    for (const [i, r] of rows.entries()) {
      b += r.delta;
      expect([r.seq, r.balance]).toEqual([i + 1, b]);
      expect(b).toBeGreaterThanOrEqual(0);
    }
    const [{ n }] = await db.select({ n: o.sql<number>`coalesce(sum(remaining), 0)::int` }).from(s.creditGrants).where(o.eq(s.creditGrants.userId, id));
    expect(n).toBe(b);
    expect((await c.creditMismatches()).filter((m) => m.userId === id)).toEqual([]);
    return rows;
  };

  it("twenty requests at once spend each credit once and never go below zero", { timeout: 60_000 }, async () => {
    expect(await c.creditBalance(id)).toMatchObject({ total: 100, plan: 100, planAmount: 100, paid: false });
    const r = await Promise.all(Array.from({ length: 20 }, (_, i) => take(`k${i}`, "summary")));
    expect(r.filter((x) => x.ok)).toHaveLength(10);
    expect(r.find((x) => !x.ok)).toEqual({ ok: false, remaining: 0, price: 10 });
    expect(await total()).toBe(0);
    expect(told).toEqual(["You have 20 AI credits left.", "Your AI credits are used up. See when new ones come."]);
    await sound();
  });

  /** Disha's way: only with the press (and its price) or a permission that stands at that moment. */
  const disha = (key: string, consent: import("./index").Consent = {}) => c.takeCredits(id, { action: "tutor", key, consent });
  const why = async () => (await db.select({ why: s.creditLedger.why }).from(s.creditLedger).where(o.and(o.eq(s.creditLedger.userId, id), o.eq(s.creditLedger.kind, "use"))).orderBy(s.creditLedger.seq)).map((r) => r.why);

  it("nobody said yes: asked, and nothing is taken; a yes to a lower price is no yes", { timeout: 60_000 }, async () => {
    expect(await disha("a")).toEqual({ ok: false, ask: true, remaining: 100, price: 4 });
    expect(await disha("a", { pay: 3, allow: "always" })).toMatchObject({ ok: false, ask: true });
    expect(await c.creditChoice(id)).toBeNull();
    expect(await disha("a", { pay: 4, allow: "once" })).toMatchObject({ ok: true, stands: null });
    expect(await disha("b")).toMatchObject({ ok: false, ask: true });
    expect(await total()).toBe(96);
    expect(await why()).toEqual(["pressed"]);
  });

  it("“the next 5 times” is five, this one included, however many tabs ask at once", { timeout: 60_000 }, async () => {
    expect(await disha("1", { pay: 4, allow: "times" })).toMatchObject({ ok: true, stands: { by: "times", left: 4 } });
    const many = await Promise.all(Array.from({ length: 12 }, (_, i) => disha(`t${i}`)));
    expect(many.filter((r) => r.ok)).toHaveLength(4);
    expect(many.filter((r) => !r.ok && r.ask)).toHaveLength(8);
    expect(many.flatMap((r) => (r.ok ? [r.stands?.left ?? 0] : [])).sort()).toEqual([0, 1, 2, 3]);
    expect(await total()).toBe(80);
    expect(await why()).toEqual(["pressed", "times", "times", "times", "times"]);
    await sound();
  });

  it("one of the five that failed comes back, but not after they have chosen anew", { timeout: 60_000 }, async () => {
    await disha("1", { pay: 4, allow: "times" });
    const r = await disha("2");
    if (!r.ok) throw new Error("not charged");
    await c.refundCharge(r.charge);
    expect(await c.creditChoice(id)).toMatchObject({ times: 4 });
    const again = await disha("3");
    if (!again.ok) throw new Error("not charged");
    await c.chooseCredits(id, { upTo: 0 });
    await c.refundCharge(again.charge);
    expect(await c.creditChoice(id)).toMatchObject({ times: 0 });
    expect(await disha("4")).toMatchObject({ ask: true });
  });

  it("“all day today” ends with the day in Dhaka, and covers only the price agreed to", { timeout: 60_000 }, async () => {
    expect(await disha("1", { pay: 4, allow: "day" })).toMatchObject({ ok: true, stands: { by: "day" } });
    expect(await disha("2")).toMatchObject({ ok: true });
    expect(await c.takeCredits(id, { action: "summary", key: "s", consent: {} })).toMatchObject({ ok: false, ask: true, price: 10 });
    const [row] = await db.select().from(s.creditChoices).where(o.eq(s.creditChoices.userId, id));
    expect(row.dayUntil!.toISOString()).toMatch(/T18:00:00.000Z$/);
    await db.update(s.creditChoices).set({ dayUntil: new Date(Date.now() - 1000) }).where(o.eq(s.creditChoices.userId, id));
    expect(await disha("3")).toMatchObject({ ok: false, ask: true });
    expect(await why()).toEqual(["pressed", "day"]);
  });

  it("“ask every time” counts for the very next question, whatever was allowed before, in every tab", { timeout: 60_000 }, async () => {
    for (const allow of ["times", "day", "always"] as const) {
      expect(await disha(`${allow}1`, { pay: 4, allow })).toMatchObject({ ok: true });
      expect(await disha(`${allow}2`)).toMatchObject({ ok: true });
      expect(await c.chooseCredits(id, { upTo: 0 })).toEqual({ upTo: 0, times: 0, today: false, perDay: null, perMonth: null });
      const tabs = await Promise.all([disha(`${allow}3`), disha(`${allow}4`)]);
      expect(tabs).toEqual([expect.objectContaining({ ask: true }), expect.objectContaining({ ask: true })]);
    }
    expect(await why()).toEqual(["pressed", "times", "pressed", "day", "pressed", "upto:5"]);
    // A ceiling alone says nothing about asking.
    await disha("x", { pay: 4, allow: "times" });
    expect(await c.chooseCredits(id, { perDay: 90 })).toMatchObject({ times: 4, perDay: 90 });
  });

  it("the setting changed while many questions are on their way: none is taken after it", { timeout: 60_000 }, async () => {
    await c.addCredits(id, { amount: 500, source: "gift", days: null });
    await disha("first", { pay: 4, allow: "always" });
    const all = Array.from({ length: 15 }, (_, i) => disha(`r${i}`));
    await c.chooseCredits(id, { upTo: 0 });
    const [choice] = await db.select().from(s.creditChoices).where(o.eq(s.creditChoices.userId, id));
    await Promise.all(all);
    const late = await db.select().from(s.creditLedger).where(o.and(o.eq(s.creditLedger.userId, id), o.eq(s.creditLedger.why, "upto:5")));
    expect(await disha("after")).toMatchObject({ ask: true });
    expect(choice.upTo).toBe(0);
    expect(late.length).toBeLessThanOrEqual(15);
    await sound();
  });

  it("the owner gives a wrongly taken use back, once", { timeout: 60_000 }, async () => {
    const r = await disha("1", { pay: 4 });
    if (!r.ok) throw new Error("not charged");
    await c.keepCharge(r.charge);
    expect((await c.creditHistory(id)).rows[0]).toMatchObject({ delta: -4, why: "pressed", back: false });
    expect(await c.giveBack(r.charge.id)).toEqual({ userId: id, credits: 4 });
    expect(await c.giveBack(r.charge.id)).toEqual({ userId: id, credits: 0 });
    expect((await c.creditHistory(id)).rows[1]).toMatchObject({ delta: -4, back: true });
    expect(await total()).toBe(100);
    await sound();
  });

  it("the same job pays once, and a failed one gets everything back once", { timeout: 60_000 }, async () => {
    const same = await Promise.all(Array.from({ length: 8 }, () => take("job", "coach")));
    expect(same.filter((x) => x.ok && !x.repeat)).toHaveLength(1);
    expect(await total()).toBe(93);
    const first = same[0];
    if (!first.ok) throw new Error("not charged");
    expect(await Promise.all([c.refundCharge(first.charge), c.refundCharge(first.charge)])).toEqual(expect.arrayContaining([true, false]));
    expect(await total()).toBe(100);
    // Asked for again after it failed, it pays again; once kept, it can't be refunded.
    const again = await take("job", "coach");
    if (!again.ok) throw new Error("not charged");
    await c.keepCharge(again.charge);
    expect(await c.refundCharge(again.charge)).toBe(false);
    expect(await total()).toBe(93);
    expect((await sound()).map((r) => r.kind)).toEqual(["plan", "use", "refund", "use"]);
  });

  it("spends the plan's credits first, then the ones that end first", { timeout: 60_000 }, async () => {
    await c.addCredits(id, { amount: 10, source: "pack", days: 365 });
    await c.addCredits(id, { amount: 10, source: "gift", days: 5 });
    expect(await c.creditBalance(id)).toMatchObject({ total: 120, plan: 100, bought: 20 });
    for (let i = 0; i < 4; i++) await take(`q${i}`, "quiz10");
    expect(await c.creditBalance(id)).toMatchObject({ plan: 0, bought: 20 });
    const r = await take("w", "tutor", { times: 3 });
    if (!r.ok) throw new Error("not charged");
    const left = async () => (await db.select().from(s.creditGrants).where(o.and(o.eq(s.creditGrants.userId, id), o.ne(s.creditGrants.source, "plan")))).map((g) => [g.source, g.remaining]).sort();
    expect(await left()).toEqual([["gift", 0], ["pack", 8]]);
    await c.refundCharge(r.charge);
    expect(await left()).toEqual([["gift", 10], ["pack", 10]]);
    await sound();
  });

  it("bought credits end on their day; a new period replaces the old one's rest", { timeout: 60_000 }, async () => {
    await c.addCredits(id, { amount: 50, source: "pack", days: 1 });
    await take("a");
    await db.update(s.creditGrants).set({ expiresAt: new Date(Date.now() - 1000) }).where(o.eq(s.creditGrants.userId, id));
    // Last month's grant is over: this month's is made, nothing carries over.
    await db.update(s.creditGrants).set({ periodKey: "free:2000-01" }).where(o.and(o.eq(s.creditGrants.userId, id), o.eq(s.creditGrants.source, "plan")));
    expect(await total()).toBe(100);
    await take("b");
    expect(await total()).toBe(96);
    expect((await sound()).map((r) => [r.kind, r.delta])).toEqual(expect.arrayContaining([["expire", -50], ["expire", -96], ["plan", 100]]));
  });

  it("a new plan starts with its own credits, and Free comes back with what was left of it", { timeout: 60_000 }, async () => {
    await take("free");
    await c.addCredits(id, { amount: 30, source: "pack", days: 365 });
    await subscribe({ source: "trial", days: 14 });
    expect(await c.creditBalance(id)).toMatchObject({ total: 230, plan: 200, renewsAt: null, paid: true });
    await take("trial");
    await subscribe();
    expect(await c.creditBalance(id)).toMatchObject({ total: 1030, plan: 1000, bought: 30 });
    await take("pro");
    expect(await total()).toBe(1026);
    await db.update(s.subscriptions).set({ status: "canceled", endsAt: new Date() }).where(o.eq(s.subscriptions.userId, id));
    expect(await total()).toBe(126);
    await take("after");
    expect(await total()).toBe(122);
    await sound();
  });

  it("a long plan gives its credits month by month", { timeout: 60_000 }, async () => {
    await subscribe({ from: new Date(Date.now() - 40 * DAY), days: 365 });
    await take("x");
    const [g] = await db.select().from(s.creditGrants).where(o.eq(s.creditGrants.userId, id));
    expect(g).toMatchObject({ amount: 1000, remaining: 996 });
    expect(g.periodKey).toMatch(/:1$/);
    expect(g.expiresAt!.getTime() - Date.now()).toBeLessThan(31 * DAY);
  });

  it("a raise from now tops up a running period once, and a cut takes nothing", { timeout: 60_000 }, async () => {
    await subscribe();
    await take("x");
    await db.update(s.plans).set({ credits: 1200, creditsNow: 1200, creditsNowAt: new Date() }).where(o.eq(s.plans.id, pro));
    expect(await total()).toBe(1196);
    await take("y");
    await take("z");
    expect(await total()).toBe(1188);
    await db.update(s.plans).set({ credits: 500, creditsNow: 500, creditsNowAt: new Date() }).where(o.eq(s.plans.id, pro));
    expect(await total()).toBe(1188);
    await db.update(s.plans).set({ credits: 1000, creditsNow: null, creditsNowAt: null }).where(o.eq(s.plans.id, pro));
    await sound();
  });

  it("an exam's answers take what is left when it is too little, but not from nothing", { timeout: 60_000 }, async () => {
    for (let i = 0; i < 4; i++) await take(`q${i}`, i ? "quiz10" : "summary");
    expect(await total()).toBe(15);
    expect(await take("attempt:1", "grade", { times: 9, atMost: true, settled: true, ref: "attempt:1" })).toMatchObject({ ok: true, charge: { amount: 15, remaining: 0 } });
    expect(await take("attempt:1", "grade", { times: 9, atMost: true, settled: true })).toMatchObject({ ok: true, repeat: true });
    expect(await take("attempt:2", "grade", { times: 1, atMost: true })).toMatchObject({ ok: false });
    await sound();
  });

  it("credits held by a worker that died come back, and the history can be read", { timeout: 60_000 }, async () => {
    const r = await take("dead");
    if (!r.ok) throw new Error("not charged");
    await db.update(s.creditCharges).set({ createdAt: new Date(Date.now() - 3_600_000) }).where(o.eq(s.creditCharges.id, r.charge.id));
    expect((await c.creditUpkeep()).released).toBeGreaterThanOrEqual(1);
    expect(await total()).toBe(100);
    await take("kept", "pdf");
    const h = await c.creditHistory(id, { per: 2 });
    expect(h).toMatchObject({ pages: 2, rows: [{ delta: -4, balance: 96, action: "pdf" }, { kind: "refund" }] });
    expect((await c.creditHistory(id, { only: "add" })).rows.map((x) => x.kind)).toEqual(["refund", "plan"]);
    expect((await c.creditUse(id)).actions).toEqual([{ action: "pdf", n: 4 }]);
  });
});

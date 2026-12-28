import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mail = vi.fn(async () => {});
vi.mock("@/lib/email", async (orig) => ({ ...(await orig<typeof import("@/lib/email")>()), queueEmail: mail }));

const TAG = `itest-cost-${Date.now()}`;
const tables = async () => {
  const [{ db }, s, orm] = await Promise.all([import("@/lib/db"), import("@/lib/db/schema"), import("drizzle-orm")]);
  return { db, s, ...orm };
};

describe.runIf(process.env.ITEST)("AI costs and alerts (local Postgres)", () => {
  // A month of its own, far from the other tests' rows.
  const now = new Date("2031-05-20T06:00:00Z");
  const call = (o: object) => ({ feature: "tutor", provider: "gemini", model: TAG, ok: true, createdAt: now, ...o });
  beforeAll(async () => {
    vi.stubEnv("ADMIN_EMAIL", "owner@example.invalid");
    const { db, s } = await tables();
    await db.insert(s.users).values({ id: TAG, name: "Cost test", email: `${TAG}@example.invalid`, emailVerified: true });
  }, 60_000);
  beforeEach(async () => {
    const { db, s, eq, like } = await tables();
    await db.delete(s.aiCalls).where(eq(s.aiCalls.model, TAG));
    await db.delete(s.aiAlerts).where(like(s.aiAlerts.key, "%2031-05%"));
    mail.mockClear();
  });
  afterAll(async () => {
    const { db, s, eq, like } = await tables();
    await db.delete(s.aiCalls).where(eq(s.aiCalls.model, TAG));
    await db.delete(s.aiAlerts).where(like(s.aiAlerts.key, "%2031-05%"));
    await db.delete(s.users).where(eq(s.users.id, TAG));
    vi.unstubAllEnvs();
  });

  it("splits the month by who asked, keeps own-AI calls out and big jobs apart", async () => {
    const { db, s } = await tables();
    const { aiCosts } = await import("./costs");
    await db.insert(s.aiCalls).values([
      call({ userId: TAG, costUsd: 0.5 }),
      call({ feature: "support", guest: true, costUsd: 0.25 }),
      call({ feature: "qgen", costUsd: 4, createdAt: new Date("2031-05-19T06:00:00Z") }),
      call({ feature: "moderation_text", costUsd: 0.05 }),
      call({ userId: TAG, payer: "user", costUsd: 99 }),
    ]);
    const c = await aiCosts(now);
    expect(c.today).toBeCloseTo(0.8);
    expect(c.month).toBeCloseTo(4.8);
    expect(c.jobs).toBeCloseTo(4);
    expect(Object.fromEntries(c.groups.map((g) => [g.key, +g.usd.toFixed(2)]))).toEqual({ staff: 4, free: 0.5, guest: 0.25, site: 0.05 });
    expect(c.people).toEqual([expect.objectContaining({ id: TAG, calls: 1 })]);
    // The big job isn't carried on to the end of the month.
    expect(c.forecast).toBeLessThan(6);
  });

  it("an alert goes out once, also when two look at the same moment", async () => {
    const { db, s } = await tables();
    const { checkAlerts } = await import("./alerts");
    await db.insert(s.aiCalls).values(call({ costUsd: 12 }));
    const both = await Promise.all([checkAlerts(now), checkAlerts(now)]);
    expect(both.flat().map((a) => a.key).filter((k) => k.includes("2031-05")).sort()).toEqual(["day:2031-05-20", "month:2031-05:10"]);
    expect((await checkAlerts(now)).filter((a) => a.key.includes("2031-05"))).toEqual([]);
    expect(mail).toHaveBeenCalledTimes(2);
  });

  it("without ADMIN_EMAIL the super admin gets the mail", async () => {
    const { db, s, eq } = await tables();
    const { checkAlerts } = await import("./alerts");
    vi.stubEnv("ADMIN_EMAIL", "");
    await db.update(s.users).set({ role: "super_admin" }).where(eq(s.users.id, TAG));
    await db.insert(s.aiCalls).values(call({ costUsd: 12 }));
    await checkAlerts(now);
    expect(mail).toHaveBeenCalledWith(expect.objectContaining({ to: `${TAG}@example.invalid` }));
    vi.stubEnv("ADMIN_EMAIL", "owner@example.invalid");
  });

  it("days without a call stay in the chart", async () => {
    const { everyDay } = await import("./costs");
    expect(everyDay([{ day: "2031-05-30", usd: 1, jobs: 0 }, { day: "2031-06-01", usd: 2, jobs: 0 }]).map((d) => [d.day, d.usd])).toEqual([["2031-05-30", 1], ["2031-05-31", 0], ["2031-06-01", 2]]);
  });

  it("a big job the owner started is not an unusual day", async () => {
    const { db, s } = await tables();
    const { checkAlerts } = await import("./alerts");
    await db.insert(s.aiCalls).values(call({ feature: "qgen", costUsd: 9 }));
    expect((await checkAlerts(now)).filter((a) => a.key.includes("2031-05"))).toEqual([]);
  });

  it("keeps the cost, the person and the cut with each call", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubEnv("AI_PROVIDERS", "gemini");
    const reply = (finishReason: string, text: string) => Response.json({ modelVersion: TAG, candidates: [{ content: { parts: [{ text }] }, finishReason }], usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 1000 } });
    const sent: number[] = [];
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)).generationConfig.maxOutputTokens);
      return sent.length === 1 ? reply("MAX_TOKENS", '{"a":') : reply("STOP", "{}");
    });
    const { completeJson } = await import("./index");
    expect((await completeJson({ system: "s", user: "u", feature: "tutor", maxOutputTokens: 500, who: { userId: TAG } })).text).toBe("{}");
    expect(sent).toEqual([500, 1000]);
    const { db, s, eq } = await tables();
    const rows = await db.select().from(s.aiCalls).where(eq(s.aiCalls.model, TAG));
    expect(rows.map((r) => r.cut).sort()).toEqual([false, true]);
    for (const r of rows) {
      expect(r.costUsd).toBeCloseTo(0.002);
      expect(r.userId).toBe(TAG);
    }
    vi.unstubAllGlobals();
  });
});

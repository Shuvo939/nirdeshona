import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("taking a use before the work (local Postgres)", () => {
  it("many requests at once never go past the limit and its credits, and a failed one gives its use back", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const { entitlement, releaseUse, reserveUse } = await import("./index");
    const id = `itest-reserve-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Reserve test", email: `${id}@example.invalid`, emailVerified: true });
    const burst = async () => (await Promise.all(Array.from({ length: 35 }, () => reserveUse(id, "exam.custom")))).filter((r) => r !== null);
    try {
      // Free: 30 a day.
      const first = await burst();
      expect(first).toHaveLength(30);
      expect(await entitlement(id, "exam.custom")).toMatchObject({ used: 30, remaining: 0, allowed: false });

      await releaseUse(first[0]);
      expect(await entitlement(id, "exam.custom")).toMatchObject({ used: 29, remaining: 1 });
      expect(await reserveUse(id, "exam.custom")).toMatchObject({ remaining: 0, creditId: null });

      // Past the limit, credits from two grants are spent, no more than there are.
      await db.insert(s.creditGrants).values([
        { userId: id, feature: "exam.custom", amount: 2, remaining: 2, expiresAt: new Date(Date.now() + 3_600_000) },
        { userId: id, feature: "exam.custom", amount: 1, remaining: 1 },
      ]);
      const credits = await burst();
      expect(credits).toHaveLength(3);
      expect(credits.every((c) => c.creditId)).toBe(true);
      expect(await entitlement(id, "exam.custom")).toMatchObject({ used: 30, credits: 0, allowed: false });
      await releaseUse(credits[0]);
      expect(await entitlement(id, "exam.custom")).toMatchObject({ used: 30, credits: 1, remaining: 1 });
    } finally {
      await db.delete(s.creditGrants).where(eq(s.creditGrants.userId, id));
      await db.delete(s.usageCounters).where(eq(s.usageCounters.userId, id));
      await db.delete(s.users).where(eq(s.users.id, id));
    }
  });
});

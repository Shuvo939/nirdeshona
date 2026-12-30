import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("a tool's work in the account (local Postgres)", () => {
  it("nothing newer is written over, one taken out stays out until asked again, and it is one's own", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { inArray } = await import("drizzle-orm");
    const { dropWork, keepWork, keptSets, keptWork } = await import("./keep-store");
    const [a, b] = ["a", "b"].map((x) => `itest-work-${x}-${Date.now()}`);
    await db.insert(s.users).values([a, b].map((id) => ({ id, name: "Work test", email: `${id}@example.invalid`, emailVerified: true })));
    try {
      const one = await keepWork(a, "results", { v: 1 }, 0, true);
      if (typeof one === "string") throw new Error(one);
      expect(await keptWork(a, "results")).toEqual({ at: one.at, work: { v: 1 } });
      expect(await keptWork(b, "results")).toBeNull();
      const two = await keepWork(a, "results", { v: 2 }, one.at, false);
      if (typeof two === "string") throw new Error(two);
      // The first device again, not knowing of the second's.
      if (two.at > one.at) expect(await keepWork(a, "results", { v: 3 }, one.at, false)).toBe("newer");
      expect((await keptWork(a, "results"))?.work).toEqual({ v: 2 });
      await dropWork(b, "results");
      expect(await keptWork(a, "results")).not.toBeNull();
      await dropWork(a, "results");
      expect(await keptSets(a)).toMatchObject([{ set: "results", gone: true }]);
      expect(await keepWork(a, "results", { v: 4 }, Date.now() + 1000, false)).toBe("gone");
      expect(await keepWork(a, "results", { v: 4 }, 0, true)).toHaveProperty("at");
    } finally {
      await db.delete(s.users).where(inArray(s.users.id, [a, b]));
    }
  });
});

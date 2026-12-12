import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("surveys (local Postgres)", () => {
  it("takes answers, limits senders and totals the results", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const lib = await import("./index");
    const { addDays, dhakaToday } = await import("@/lib/circulars/rules");
    const tag = `itest-${Date.now()}`;
    const questions = [
      { id: "a", kind: "single" as const, bn: "ক্লাস", en: "", required: true, options: [{ id: "x", bn: "নবম", en: "" }, { id: "y", bn: "দশম", en: "" }] },
      { id: "b", kind: "multi" as const, bn: "বিষয়", en: "", required: false, options: [{ id: "m", bn: "গণিত", en: "" }, { id: "p", bn: "পদার্থ", en: "" }] },
      { id: "c", kind: "rating" as const, bn: "রেটিং", en: "", required: true, options: [] },
      { id: "d", kind: "short" as const, bn: "মতামত", en: "", required: false, options: [] },
    ];
    const [open, members, past] = await db
      .insert(s.surveys)
      .values([
        { slug: `${tag}-open`, titleBn: `${tag} খোলা`, status: "open", questions },
        { slug: `${tag}-members`, titleBn: `${tag} সদস্য`, status: "open", audience: "members", questions },
        { slug: `${tag}-past`, titleBn: `${tag} শেষ`, status: "open", closesOn: addDays(dhakaToday(), -1), questions },
      ])
      .returning();
    const [user] = await db.select({ id: s.users.id }).from(s.users).limit(1);
    try {
      const listed = (await lib.listOpenSurveys()).filter((r) => r.slug.startsWith(tag)).map((r) => r.slug);
      expect(listed.sort()).toEqual([`${tag}-members`, `${tag}-open`]);

      const guest = { userId: null, ipHash: `ip-${tag}` };
      expect(await lib.submitResponse(open, { a: "x", b: ["m", "p"], c: 5, d: "ভালো" }, guest)).toBe("ok");
      expect(await lib.submitResponse(open, { a: "x", b: ["m"], c: 3 }, guest)).toBe("ok");
      expect(await lib.submitResponse(open, { a: "y", c: 4 }, guest)).toBe("ok");
      expect(await lib.submitResponse(open, { a: "y", c: 4 }, guest)).toBe("rate_limited");
      expect(await lib.submitResponse(open, { a: "y", c: 1 }, { userId: null, ipHash: `ip2-${tag}` })).toBe("ok");
      expect(await lib.submitResponse(past, { a: "y", c: 1 }, guest)).toBe("closed");
      expect(await lib.submitResponse(members, { a: "y", c: 1 }, guest)).toBe("sign_in");
      if (user) {
        expect(await lib.submitResponse(members, { a: "y", c: 2 }, { userId: user.id, ipHash: null })).toBe("ok");
        expect(await lib.submitResponse(members, { a: "x", c: 2 }, { userId: user.id, ipHash: null })).toBe("duplicate");
        expect(await lib.hasAnswered(members.id, user.id)).toBe(true);
      }

      const { total, results } = await lib.surveyResults(open);
      expect(total).toBe(4);
      expect(results[0]).toEqual({ id: "a", kind: "single", answered: 4, counts: { x: 2, y: 2 } });
      expect(results[1]).toEqual({ id: "b", kind: "multi", answered: 2, counts: { m: 2, p: 1 } });
      expect(results[2]).toMatchObject({ kind: "rating", answered: 4, average: 3.3 });
      expect(results[3]).toEqual({ id: "d", kind: "short", answered: 1 });
      expect((await lib.textAnswers(open.id, "d")).map((r) => r.v)).toEqual(["ভালো"]);
      expect(await lib.responseCount(open.id)).toBe(4);
      expect((await lib.exportResponses(open.id)).length).toBe(4);
    } finally {
      for (const x of [open, members, past]) await db.delete(s.surveys).where(eq(s.surveys.id, x.id));
    }
  });
});

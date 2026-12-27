import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("criteria before a question goes live (local Postgres)", () => {
  it("finds missing or wrong criteria in the latest rubric, in parts too, and never counts a stimulus", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { inArray } = await import("drizzle-orm");
    const { lackingCriteria } = await import("./criteria-guard");
    const made: string[] = [];
    const add = async (v: Partial<typeof s.questions.$inferInsert>, ...versions: number[][]) => {
      const [q] = await db.insert(s.questions).values({ type: "written", evaluation: "ai", stem: "itest criteria", marks: 2, status: "draft", ...v }).returning({ id: s.questions.id });
      made.push(q.id);
      for (const [i, c] of versions.entries()) await db.insert(s.rubrics).values({ questionId: q.id, version: i + 1, modelAnswer: "m", criteria: c.map((maxScore, n) => ({ name: `c${n}`, maxScore })) });
      return q.id;
    };
    try {
      const none = await add({});
      const empty = await add({ type: "grammar", evaluation: "hybrid" }, []);
      const good = await add({}, [1.5, 0.5]);
      const wrong = await add({}, [1, 1], [1]); // the latest version counts
      const rule = await add({ type: "fill_blank", evaluation: "rule" });
      const okStem = await add({ type: "creative", marks: 2 });
      await add({ parentId: okStem, partLabel: "ক" }, [2]);
      const badStem = await add({ type: "comprehension", marks: 4 });
      await add({ parentId: badStem, partLabel: "a" }, [2]);
      await add({ parentId: badStem, partLabel: "b" });
      const lacking = await lackingCriteria([none, empty, good, wrong, rule, okStem, badStem]);
      expect([...lacking].sort()).toEqual([none, empty, wrong, badStem].sort());
      expect((await lackingCriteria([])).size).toBe(0);
    } finally {
      await db.delete(s.questions).where(inArray(s.questions.id, made.reverse()));
    }
  });
});

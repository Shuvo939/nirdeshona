import { eq, inArray } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("question review queue (local Postgres)", () => {
  it("lists waiting questions with verdicts, disagreements first, and filters by verdict and source", async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const rq = await import("./review-queue");
    const [sub] = await db.select({ id: s.subjects.id }).from(s.subjects).limit(1);
    const tag = `itest-${Date.now()}`;
    const rows = await db
      .insert(s.questions)
      .values([
        { type: "mcq_single", stem: `${tag} agree`, status: "ai_checked", subjectId: sub.id },
        { type: "mcq_single", stem: `${tag} disagree`, status: "review", subjectId: sub.id },
        { type: "mcq_single", stem: `${tag} manual`, status: "review", subjectId: sub.id },
        { type: "mcq_single", stem: `${tag} live`, status: "active", subjectId: sub.id },
      ])
      .returning({ id: s.questions.id });
    const ids = rows.map((r) => r.id);
    try {
      await db.insert(s.questionOptions).values(ids.flatMap((id) => ["ক", "খ"].map((text, i) => ({ questionId: id, text, isCorrect: i === 0, sort: i }))));
      await db.insert(s.questionAiMeta).values([
        { questionId: ids[0], provider: "gemini", model: "m", promptVersion: "qgen-v1", verdict: "agree" },
        { questionId: ids[1], provider: "gemini", model: "m", promptVersion: "qgen-v1", verdict: "disagree", notes: "Verifier chose B" },
      ]);
      await db.insert(s.questionSources).values([ids[0], ids[1]].map((questionId) => ({ questionId, kind: "ai" as const })));

      const all = await rq.reviewQueue({ subjectId: sub.id, page: 1 });
      const mine = all.rows.filter((r) => r.stem.startsWith(tag));
      const order = mine.map((r) => r.stem.replace(`${tag} `, ""));
      expect(order[0]).toBe("disagree");
      expect([...order].sort()).toEqual(["agree", "disagree", "manual"]);
      expect(mine[0].options).toHaveLength(2);
      expect(mine[0].sources).toEqual(["AI"]);

      const dis = await rq.reviewQueue({ subjectId: sub.id, verdict: "disagree", page: 1 });
      expect(dis.rows.some((r) => r.id === ids[0])).toBe(false);
      const ai = await rq.reviewQueue({ subjectId: sub.id, source: "ai", page: 1 });
      expect(ai.rows.some((r) => r.id === ids[2])).toBe(false);

      const counts = await rq.queueCounts({ subjectId: sub.id });
      expect(counts.by.agree).toBeGreaterThanOrEqual(1);
      expect(counts.by.manual).toBeGreaterThanOrEqual(1);
    } finally {
      await db.delete(s.questions).where(inArray(s.questions.id, ids));
      const left = await db.select({ id: s.questions.id }).from(s.questions).where(eq(s.questions.id, ids[0]));
      expect(left).toHaveLength(0);
    }
  }, 60_000);
});

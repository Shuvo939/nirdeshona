import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("performance coach (local Postgres, AI mocked)", () => {
  it("finds weak topics, advises once and reuses the advice while results are unchanged", { timeout: 60_000 }, async () => {
    const ai = vi.fn(async () => ({ provider: "mock", model: "m", text: '{"summary":"বলবিদ্যায় জোর দিন","steps":["দিন ১: বল অধ্যায়"],"tips":[{"topic":"বল","tip":"সূত্র লিখে অনুশীলন"}]}', latencyMs: 1, attempts: [] }));
    vi.doMock("@/lib/ai", async (orig) => ({ ...(await orig<typeof import("@/lib/ai")>()), configuredProviders: () => ["mock"], completeJson: ai }));
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { and, eq } = await import("drizzle-orm");
    const { coachAdvice, coachStats, savedAdvice } = await import("./index");
    const id = `itest-coach-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Coach test", email: `${id}@example.invalid`, emailVerified: true });
    const [level] = await db.insert(s.levels).values({ slug: id, nameBn: "টেস্ট স্তর", nameEn: "Test level" }).returning({ id: s.levels.id });
    const [subject] = await db.insert(s.subjects).values({ levelId: level.id, slug: id, nameBn: "পদার্থবিজ্ঞান", nameEn: "Physics" }).returning({ id: s.subjects.id });
    const [weak, strong] = await db.insert(s.chapters).values([{ subjectId: subject.id, nameBn: "বল" }, { subjectId: subject.id, nameBn: "আলো" }]).returning({ id: s.chapters.id });
    const qs = await db
      .insert(s.questions)
      .values([...Array(12)].map((_, i) => ({ subjectId: subject.id, chapterId: i < 6 ? weak.id : strong.id, type: "mcq_single" as const, stem: `q${i}` })))
      .returning({ id: s.questions.id });
    const [exam] = await db.insert(s.exams).values({ slug: id, title: "Coach test" }).returning({ id: s.exams.id });
    const now = new Date();
    const answer = async (attemptNo: number, n: number) => {
      const [a] = await db
        .insert(s.examAttempts)
        .values({ examId: exam.id, userId: id, attemptNo, status: "graded", expiresAt: now, submittedAt: now, layout: { questions: [], options: {} } })
        .returning({ id: s.examAttempts.id });
      await db.insert(s.attemptAnswers).values(qs.slice(0, n).map((q, i) => ({ attemptId: a.id, questionId: q.id, maxScore: 1, score: i < 6 ? (i < 2 ? 1 : 0) : 1, status: "graded" as const, timeSpentMs: 20_000 })));
    };
    try {
      await answer(1, 8);
      expect(await coachAdvice(id, "bn")).toEqual({ ok: false, error: "few" });
      await db.delete(s.examAttempts).where(eq(s.examAttempts.userId, id));
      await answer(1, 12);

      const stats = await coachStats(id, "bn");
      expect(stats.answered).toBe(12);
      expect(stats.weak.map((t) => t.chapter)).toEqual(["বল"]);
      expect(stats.strong.map((t) => t.chapter)).toEqual(["আলো"]);
      expect(await savedAdvice(id, stats, "bn")).toBeNull();

      const first = await coachAdvice(id, "bn");
      expect(first.ok && !first.cached && first.remaining).toBe(3);
      expect(ai).toHaveBeenCalledTimes(1);
      const prompt = (ai.mock.calls[0] as unknown as [{ user: string }])[0].user;
      expect(prompt).toContain("বল");
      expect(prompt).not.toContain(id);

      const again = await coachAdvice(id, "bn");
      expect(again.ok && again.cached && again.remaining).toBe(3);
      expect(ai).toHaveBeenCalledTimes(1);
      expect((await savedAdvice(id, stats, "bn"))?.current).toBe(true);

      await answer(2, 12);
      expect((await savedAdvice(id, await coachStats(id, "bn"), "bn"))?.current).toBe(false);
      const changed = await coachAdvice(id, "bn");
      expect(changed.ok && !changed.cached && changed.remaining).toBe(2);
      expect(ai).toHaveBeenCalledTimes(2);
    } finally {
      await db.delete(s.usageCounters).where(and(eq(s.usageCounters.userId, id), eq(s.usageCounters.feature, "ai.coach")));
      await db.delete(s.exams).where(eq(s.exams.id, exam.id));
      await db.delete(s.questions).where(eq(s.questions.subjectId, subject.id));
      await db.delete(s.levels).where(eq(s.levels.id, level.id));
      await db.delete(s.users).where(eq(s.users.id, id));
      vi.doUnmock("@/lib/ai");
    }
  });
});

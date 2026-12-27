import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/ai", async (original) => ({
  ...(await original<typeof import("@/lib/ai")>()),
  completeJson: async () => {
    throw new Error("provider down");
  },
}));
vi.mock("@/lib/community/notify", () => ({ notify: async () => {} }));

describe.runIf(process.env.ITEST)("an answer the AI could not grade (local Postgres)", () => {
  it("has no score, keeps the attempt out of finished results, and finishes with the teacher's mark", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { processGradingJob, recomputeAttempt } = await import("./service");
    const { listMyAttempts } = await import("./view");
    const id = `itest-inc-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Incomplete", email: `${id}@example.test` });
    const [exam] = await db.insert(s.exams).values({ slug: id, title: id, mode: "practice", status: "open", durationMinutes: 10 }).returning();
    const [mcq, essay] = await db.insert(s.questions).values([{ type: "mcq_single", stem: id, marks: 1 }, { type: "written", evaluation: "ai", stem: id, marks: 4 }]).returning({ id: s.questions.id });
    try {
      const [at] = await db.insert(s.examAttempts).values({ examId: exam.id, userId: id, status: "grading", submittedAt: new Date(), expiresAt: new Date(), layout: { questions: [mcq.id, essay.id], options: {} }, maxScore: 5 }).returning();
      const [, answer] = await db
        .insert(s.attemptAnswers)
        .values([
          { attemptId: at.id, questionId: mcq.id, status: "graded", score: 1, maxScore: 1, gradedBy: "rule" },
          { attemptId: at.id, questionId: essay.id, status: "pending", maxScore: 4, response: { text: "উত্তর" } },
        ])
        .returning();
      await db.insert(s.gradingJobs).values({ answerId: answer.id, tries: 50 }); // the next failure gives up
      expect(await processGradingJob(answer.id)).toBe("done");

      const read = async () => {
        const [a] = await db.select().from(s.attemptAnswers).where(eq(s.attemptAnswers.id, answer.id));
        const [t] = await db.select().from(s.examAttempts).where(eq(s.examAttempts.id, at.id));
        return { status: a.status, score: a.score, attempt: t.status, total: t.totalScore, gradedAt: t.gradedAt };
      };
      expect(await read()).toEqual({ status: "needs_review", score: null, attempt: "grading", total: 1, gradedAt: null });
      expect((await listMyAttempts(id))[0]).toMatchObject({ incomplete: true });

      // What reviewAnswer() (the teacher's mark) writes.
      await db.update(s.attemptAnswers).set({ score: 3, status: "graded", gradedBy: "teacher" }).where(eq(s.attemptAnswers.id, answer.id));
      await recomputeAttempt(at.id);
      expect(await read()).toMatchObject({ status: "graded", score: 3, attempt: "graded", total: 4 });
      expect((await listMyAttempts(id))[0]).toMatchObject({ incomplete: false });

      // An AI mark a teacher should double-check still counts, as before.
      await db.update(s.attemptAnswers).set({ status: "needs_review", gradedBy: "ai" }).where(eq(s.attemptAnswers.id, answer.id));
      await recomputeAttempt(at.id);
      expect(await read()).toMatchObject({ attempt: "graded", total: 4 });
    } finally {
      await db.delete(s.exams).where(eq(s.exams.id, exam.id));
      await db.delete(s.questions).where(eq(s.questions.stem, id));
      await db.delete(s.users).where(eq(s.users.id, id));
    }
  });
});

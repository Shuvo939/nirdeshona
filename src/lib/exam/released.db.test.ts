import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
const deleted: string[] = [];
vi.mock("@/lib/storage/r2", async (orig) => ({ ...(await orig<typeof import("@/lib/storage/r2")>()), deleteObject: async (_: string, key: string) => void deleted.push(key) }));

describe.runIf(process.env.ITEST)("results before their publish time (local Postgres)", () => {
  it("shows no score, mistake or statistic anywhere until then, and everything after", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq, inArray, sql } = await import("drizzle-orm");
    const { exportAccount, deleteAccount } = await import("@/lib/account/security");
    const { coachStats, coachExtras } = await import("@/lib/coach");
    const { bestQuizPct, quizState } = await import("@/lib/courses");
    const { syncCards } = await import("@/lib/study");
    const { memberTrash } = await import("@/lib/trash/member");
    const { myPractice } = await import("./stats");

    const id = `itest-rel-${Date.now()}`;
    const teacher = `${id}-t`;
    await db.insert(s.users).values([id, teacher].map((u) => ({ id: u, name: "Release test", email: `${u}@example.invalid`, emailVerified: true })));
    const [level] = await db.insert(s.levels).values({ slug: id, nameBn: "স্তর", nameEn: "Level" }).returning({ id: s.levels.id });
    const [subject] = await db.insert(s.subjects).values({ levelId: level.id, slug: id, nameBn: "বিষয়", nameEn: "Subject" }).returning({ id: s.subjects.id });
    const qs = await db
      .insert(s.questions)
      .values([1, 2].map((i) => ({ subjectId: subject.id, type: "mcq_single" as const, stem: `q${i}`, status: "active" as const })))
      .returning({ id: s.questions.id });
    const soon = new Date(Date.now() + 3600_000);
    // A live exam an admin already closed, whose results come out in an hour.
    const [exam] = await db.insert(s.exams).values({ slug: id, title: "Held back", mode: "live", status: "closed", subjectId: subject.id, resultPublishAt: soon }).returning({ id: s.exams.id });
    await db.insert(s.examQuestions).values(qs.map((q, i) => ({ examId: exam.id, questionId: q.id, sort: i })));
    const now = new Date();
    const [a] = await db
      .insert(s.examAttempts)
      .values({ examId: exam.id, userId: id, attemptNo: 1, status: "graded", expiresAt: now, submittedAt: now, hiddenAt: now, totalScore: 1, maxScore: 2, layout: { questions: [], options: {} } })
      .returning({ id: s.examAttempts.id });
    const answers = await db
      .insert(s.attemptAnswers)
      .values(qs.map((q, i) => ({ attemptId: a.id, questionId: q.id, maxScore: 1, score: i, status: "graded" as const })))
      .returning({ id: s.attemptAnswers.id });

    const seen = async () => {
      await syncCards(id);
      const [practice, stats, extras, trash, data, best, quiz, cards] = await Promise.all([
        myPractice(id),
        coachStats(id, "bn"),
        coachExtras(id),
        memberTrash(id),
        exportAccount(id),
        bestQuizPct(id, exam.id),
        quizState(id, exam.id),
        db.select().from(s.reviewCards).where(eq(s.reviewCards.userId, id)),
      ]);
      return {
        answered: practice.answered,
        bySubject: practice.bySubject.length,
        recent: practice.recent.length,
        day: practice.daily.at(-1)?.avgPct ?? null,
        coach: stats.answered,
        coachExams: extras.recent.length,
        types: extras.byType.length,
        trash: trash.find((t) => t.kind === "result")?.detail ?? null,
        export: data.examAttempts[0].score,
        exportMarks: data.examAnswers.filter((x) => x.score !== null).length,
        best,
        latest: quiz.latest?.pct ?? null,
        cards: cards.length,
      };
    };
    try {
      expect(await seen()).toEqual({ answered: 0, bySubject: 0, recent: 0, day: null, coach: 0, coachExams: 0, types: 0, trash: null, export: null, exportMarks: 0, best: null, latest: null, cards: 0 });
      await db.update(s.exams).set({ resultPublishAt: sql`now() - interval '1 minute'` }).where(eq(s.exams.id, exam.id));
      expect(await seen()).toEqual({ answered: 2, bySubject: 1, recent: 1, day: 50, coach: 2, coachExams: 1, types: 1, trash: "1 / 2", export: 1, exportMarks: 2, best: 50, latest: 50, cards: 1 });

      // A teacher who reviewed an answer can still delete their account: the review stays without a
      // name, and their own pictures go (not the ones they put in a post).
      await db.insert(s.gradingReviews).values({ answerId: answers[0].id, reviewerId: teacher, oldScore: 0, newScore: 1 });
      await db.insert(s.media).values(["avatars", "covers", "blog"].map((f) => ({ bucket: "public", key: `${f}/${id}.webp`, mime: "image/webp", size: 1, uploadedBy: teacher })));
      const [inst] = await db.insert(s.institutions).values({ slug: id, name: "School", studentCode: `${id}s`, teacherCode: `${id}t`, createdBy: teacher }).returning({ id: s.institutions.id });
      await db.insert(s.institutionMembers).values([{ institutionId: inst.id, userId: teacher, role: "admin" }, { institutionId: inst.id, userId: id, role: "teacher" }]);
      await deleteAccount(teacher, "privacy", null);
      // The institution passes to its remaining teacher.
      expect(await db.select({ u: s.institutionMembers.userId, r: s.institutionMembers.role }).from(s.institutionMembers).where(eq(s.institutionMembers.institutionId, inst.id))).toEqual([{ u: id, r: "admin" }]);
      await db.delete(s.institutions).where(eq(s.institutions.id, inst.id));
      expect((await db.select().from(s.gradingReviews).where(eq(s.gradingReviews.answerId, answers[0].id)))[0].reviewerId).toBeNull();
      expect(deleted.sort()).toEqual([`avatars/${id}.webp`, `covers/${id}.webp`]);
      expect((await db.select({ key: s.media.key }).from(s.media).where(sql`${s.media.key} like ${`%${id}%`}`)).map((m) => m.key)).toEqual([`blog/${id}.webp`]);
    } finally {
      await db.delete(s.media).where(sql`${s.media.key} like ${`%${id}%`}`);
      await db.delete(s.exams).where(eq(s.exams.id, exam.id));
      await db.delete(s.questions).where(eq(s.questions.subjectId, subject.id));
      await db.delete(s.levels).where(eq(s.levels.id, level.id));
      await db.delete(s.users).where(inArray(s.users.id, [id, teacher]));
    }
  });
});

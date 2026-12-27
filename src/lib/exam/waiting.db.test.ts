import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), after: () => {} }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/ai", async (original) => ({
  ...(await original<typeof import("@/lib/ai")>()),
  configuredProviders: () => ["gemini"],
  completeJson: async () => {
    throw new Error("provider down");
  },
}));
vi.mock("@/lib/community/notify", () => ({ notify: async () => {} }));

const tag = `itest-wait-${Date.now()}`;

describe.runIf(process.env.ITEST)("written answers and who pays for their marking (local Postgres)", { timeout: 60_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let x: typeof import("./service");
  let c: typeof import("@/lib/credits");
  let ids: string[] = [];
  const people: string[] = [];

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    x = await import("./service");
    c = await import("@/lib/credits");
    const qs = await db
      .insert(s.questions)
      .values([
        { type: "numeric", stem: tag, marks: 1 },
        { type: "written", evaluation: "ai", stem: tag, marks: 4 },
        { type: "written", evaluation: "ai", stem: tag, marks: 4 },
        { type: "written", evaluation: "ai", stem: tag, marks: 4 },
      ])
      .returning({ id: s.questions.id });
    ids = qs.map((q) => q.id);
    await db.insert(s.answerKeys).values({ questionId: ids[0], numericValue: "5" } as never);
  });
  afterAll(async () => {
    await db.delete(s.exams).where(eq(s.exams.description, tag));
    await db.delete(s.questions).where(eq(s.questions.stem, tag));
    await db.delete(s.users).where(inArray(s.users.id, people));
  });

  async function person() {
    const id = `${tag}-${people.length}`;
    people.push(id);
    await db.insert(s.users).values({ id, name: "Waiting", email: `${id}@example.test` });
    return id;
  }
  /** One right number, two written answers and one left empty. */
  async function sit(owner: { userId?: string; guestId?: string }, exam: Partial<typeof s.exams.$inferInsert> = {}) {
    const slug = `${tag}-${Math.random().toString(36).slice(2)}`;
    const [e] = await db.insert(s.exams).values({ slug, title: slug, description: tag, mode: "practice", status: "open", durationMinutes: 10, ...exam }).returning();
    const [a] = await db.insert(s.examAttempts).values({ examId: e.id, ...owner, expiresAt: new Date(Date.now() + 60_000), layout: { questions: ids, options: {} }, maxScore: 13 }).returning();
    await db.insert(s.attemptAnswers).values([
      { attemptId: a.id, questionId: ids[0], maxScore: 1, response: { value: "5" } },
      { attemptId: a.id, questionId: ids[1], maxScore: 4, response: { text: "প্রথম উত্তর" } },
      { attemptId: a.id, questionId: ids[2], maxScore: 4, response: { text: "দ্বিতীয় উত্তর" } },
      { attemptId: a.id, questionId: ids[3], maxScore: 4, response: { text: " " } },
    ]);
    await x.finalizeAttempts([a.id]);
    return a.id;
  }
  const look = async (id: string) => {
    const [a] = await db.select().from(s.examAttempts).where(eq(s.examAttempts.id, id));
    const rows = await db.select().from(s.attemptAnswers).where(eq(s.attemptAnswers.attemptId, id));
    const jobs = await db.select({ id: s.gradingJobs.id }).from(s.gradingJobs).where(inArray(s.gradingJobs.answerId, rows.map((r) => r.id)));
    return { a, rows, jobs: jobs.length, status: ids.map((q) => rows.find((r) => r.questionId === q)!.status) };
  };
  const left = async (id: string) => (await c.creditBalance(id)).total;
  const spend = async (id: string, keep: number) => {
    expect((await c.takeCredits(id, { action: "summary", key: "spend", times: 99, atMost: true, settled: true })).ok).toBe(true);
    if (keep) await c.addCredits(id, { amount: keep, source: "gift", days: null });
    expect(await left(id)).toBe(keep);
  };

  it("takes credits once, for the written answers that say something", async () => {
    const id = await person();
    const at = await sit({ userId: id });
    await x.finalizeAttempts([at]);
    const v = await look(at);
    expect(v.status).toEqual(["graded", "pending", "pending", "unanswered"]);
    expect(v.a).toMatchObject({ status: "grading", totalScore: 1, gradingPayer: "credits", gradingCredits: 6 });
    expect(v.jobs).toBe(2);
    expect(await left(id)).toBe(94);
  });

  it("marks everything when fewer credits are left than it costs", async () => {
    const id = await person();
    await spend(id, 1);
    const v = await look(await sit({ userId: id }));
    expect(v.a).toMatchObject({ gradingPayer: "credits", gradingCredits: 1 });
    expect(v.jobs).toBe(2);
    expect(await left(id)).toBe(0);
  });

  it("waits with no credits: no zero, no teacher, and marked once when asked", async () => {
    const { listMyAttempts } = await import("./view");
    const id = await person();
    await spend(id, 0);
    const at = await sit({ userId: id });
    let v = await look(at);
    expect(v.status).toEqual(["graded", "waiting", "waiting", "unanswered"]);
    expect(v.rows.filter((r) => r.status === "waiting").every((r) => r.score === null)).toBe(true);
    expect(v.a).toMatchObject({ status: "grading", gradedAt: null, totalScore: 1, gradingPayer: null });
    expect(v.jobs).toBe(0);
    expect((await listMyAttempts(id))[0]).toMatchObject({ incomplete: true });
    // Nothing turns the unfinished total into a final one.
    await x.recomputeAttempt(at);
    expect((await look(at)).a.status).toBe("grading");
    expect(await x.markWaiting(at, id)).toEqual({ error: "credits" });
    expect(await x.markWaiting(at, await person())).toEqual({ error: "not_found" });

    await c.addCredits(id, { amount: 50, source: "gift", days: null });
    const both = await Promise.all([x.markWaiting(at, id), x.markWaiting(at, id)]);
    expect(both.reduce((n, r) => n + ("queued" in r ? r.queued : 0), 0)).toBe(2);
    v = await look(at);
    expect(v.status).toEqual(["graded", "pending", "pending", "unanswered"]);
    expect(v.jobs).toBe(2);
    expect(await left(id)).toBe(44);
  });

  it("is free in live exams, an institution's exams and a course the student owns", async () => {
    const id = await person();
    const live = await sit({ userId: id }, { mode: "live", startsAt: new Date(Date.now() - 60_000), endsAt: new Date(Date.now() + 60_000) });
    expect((await look(live)).a).toMatchObject({ gradingPayer: "platform", gradingCredits: 0 });
    const { freeToMark } = await import("./payer");
    const [course] = await db.insert(s.courses).values({ slug: tag, title: tag } as never).returning({ id: s.courses.id });
    try {
      const at = await sit({ userId: id });
      const { a } = await look(at);
      const [m] = await db.insert(s.courseModules).values({ courseId: course.id, title: tag } as never).returning({ id: s.courseModules.id });
      await db.insert(s.courseLessons).values({ moduleId: m.id, courseId: course.id, title: tag, kind: "quiz", examId: a.examId } as never);
      const exam = { id: a.examId, mode: "practice" as const, competition: false, institutionId: null };
      expect(await freeToMark(exam, id)).toBe(false);
      await db.insert(s.courseGrants).values({ courseId: course.id, userId: id });
      expect(await freeToMark(exam, id)).toBe(true);
      expect(await freeToMark({ ...exam, institutionId: "x" }, id)).toBe(true);
    } finally {
      await db.delete(s.courses).where(eq(s.courses.id, course.id));
    }
    expect((await c.creditHistory(id, { only: "use" })).rows).toHaveLength(1);
  });

  it("marks a guest's answers after they sign in, with their credits", async () => {
    const guest = crypto.randomUUID();
    const at = await sit({ guestId: guest }, { guestAccess: true });
    expect((await look(at)).status).toEqual(["graded", "pending", "pending", "unanswered"]);
    expect((await look(at)).jobs).toBe(0);
    const id = await person();
    expect(await x.claimGuestAttempt(at, `g:${guest}`, id)).toEqual({ ok: true });
    expect((await look(at)).jobs).toBe(2);
    expect(await left(id)).toBe(94);
    const broke = await person();
    await spend(broke, 0);
    const other = await sit({ guestId: guest }, { guestAccess: true });
    expect(await x.claimGuestAttempt(other, `g:${guest}`, broke)).toEqual({ ok: true });
    expect((await look(other)).status).toEqual(["graded", "waiting", "waiting", "unanswered"]);
  });

  it("gives an answer's share back when the AI can't mark it", async () => {
    const id = await person();
    const at = await sit({ userId: id });
    const answer = (await look(at)).rows.find((r) => r.status === "pending")!;
    await db.update(s.gradingJobs).set({ tries: 50 }).where(eq(s.gradingJobs.answerId, answer.id));
    expect(await x.processGradingJob(answer.id)).toBe("done");
    expect(await x.processGradingJob(answer.id)).toBe("skipped");
    expect(await left(id)).toBe(97);
    expect(await c.creditMismatches()).not.toContainEqual(expect.objectContaining({ userId: id }));
  });
});

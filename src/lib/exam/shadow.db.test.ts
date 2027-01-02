import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * The hidden second mark, on a real database with the AI pretended: the student's mark stays as it was, and live
 * exams, a switched-on grade-v2 or a failing model leave nothing behind.
 */
const h = vi.hoisted(() => ({ share: 100, v2: 0, calls: [] as string[], checks: "" as string | Error }));
vi.mock("server-only", () => ({}));
vi.mock("next/server", async (orig) => ({ ...(await orig<object>()), after: () => {} }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/community/notify", () => ({ notify: async () => {} }));
vi.mock("@/lib/env", async (orig) => {
  const real = await orig<typeof import("@/lib/env")>();
  return { ...real, env: (k: string) => (k === "GRADING_MODEL" ? "gemini/gemini-3.1-flash-lite" : real.env(k as never)) };
});
vi.mock("@/lib/settings", async (orig) => {
  const real = await orig<typeof import("@/lib/settings")>();
  return { ...real, setting: async (k: string) => (k === "grading.v2" ? h.v2 : k === "grading.shadow" ? h.share : real.setting(k as never)) };
});
vi.mock("@/lib/ai", async (orig) => ({
  ...(await orig<object>()),
  completeJson: async (r: { feature: string }) => {
    h.calls.push(r.feature);
    const text = r.feature === "grading" ? JSON.stringify({ score: 1, maxScore: 2, criteria: [{ name: "ক", score: 1, maxScore: 2, reason: "r" }], feedback: "f", confidence: 0.9, needsReview: false }) : h.checks;
    if (text instanceof Error) throw text;
    return { provider: "gemini", model: "m", text, latencyMs: 5, inputTokens: 1, outputTokens: 1, attempts: [] };
  },
}));

const TEXT = "পানি জমে জমি ডুবে গেলে তাকে বন্যা বলে";
const good = JSON.stringify({ checks: [{ id: "a", evidence: "তাকে বন্যা বলে", verdict: "met", reason: "", unsure: false }], instructionInAnswer: false, feedback: "" });

describe.runIf(process.env.ITEST)("shadow marking (local Postgres)", { timeout: 60_000 }, () => {
  const id = `itest-shadow-${Date.now()}`;
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let shadow: typeof import("./shadow");
  let service: typeof import("./service");
  let question: string;
  let rubric: string;
  let n = 0;

  const mark = async (mode: "live" | "practice" = "practice") => {
    const [e] = await db.insert(s.exams).values({ slug: `${id}-${++n}`, title: id, mode, status: "open", createdBy: id }).returning({ id: s.exams.id });
    const [at] = await db.insert(s.examAttempts).values({ examId: e.id, userId: id, attemptNo: 1, status: "grading", submittedAt: new Date(), expiresAt: new Date(), maxScore: 2, layout: { questions: [question], options: {}, rubrics: { [question]: rubric } } }).returning({ id: s.examAttempts.id });
    const [a] = await db.insert(s.attemptAnswers).values({ attemptId: at.id, questionId: question, status: "pending", maxScore: 2, response: { text: `${TEXT} ${n}` } }).returning({ id: s.attemptAnswers.id });
    await db.insert(s.gradingJobs).values({ answerId: a.id });
    await service.processGradingJob(a.id);
    const [now] = await db.select().from(s.attemptAnswers).where(eq(s.attemptAnswers.id, a.id));
    return { id: a.id, score: now.score, status: now.status, shadow: await shadow.shadowOf(a.id) };
  };

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    shadow = await import("./shadow");
    service = await import("./service");
    await db.insert(s.users).values({ id, name: "Shadow", email: `${id}@example.invalid` });
    question = (await db.insert(s.questions).values({ type: "written", evaluation: "ai", language: "bn", stem: id, marks: 2 }).returning({ id: s.questions.id }))[0].id;
    rubric = (await db.insert(s.rubrics).values({ questionId: question, modelAnswer: "m", criteria: [{ name: "ক", maxScore: 2, checks: [{ id: "a", text: "সংজ্ঞা", marks: 2 }] }], checksStatus: "approved" }).returning({ id: s.rubrics.id }))[0].id;
  });
  beforeEach(() => Object.assign(h, { share: 100, v2: 0, calls: [], checks: good }));
  afterAll(async () => {
    await db.delete(s.exams).where(eq(s.exams.createdBy, id));
    await db.delete(s.questions).where(inArray(s.questions.id, [question]));
    await db.delete(s.users).where(eq(s.users.id, id));
  });

  it("keeps both marks, and the student has the old one", async () => {
    const a = await mark();
    expect(a).toMatchObject({ score: 1, status: "graded", shadow: { oldScore: 1, newScore: 2, maxScore: 2, unsure: false, problem: null } });
    expect(h.calls).toEqual(["grading", "grading-shadow"]);
    expect(await db.select().from(s.gradingVerdicts).where(eq(s.gradingVerdicts.questionId, question))).toHaveLength(0);
    expect((await db.select().from(s.gradingResults).where(eq(s.gradingResults.answerId, a.id))).map((r) => r.promptVersion)).toEqual(["grade-v1"]);

    // A teacher looks at it: both ways and the model are measured against that mark.
    await db.insert(s.gradingReviews).values({ answerId: a.id, reviewerId: id, oldScore: 1, newScore: 2 });
    expect((await shadow.shadowPairs()).find((p) => p.answerId === a.id)).toMatchObject({ oldScore: 1, newScore: 2, teacher: 2, stem: id });
    const { marksByModel } = await import("./model-marks");
    const row = (await marksByModel()).find((m) => m.provider === "gemini" && m.model === "m" && m.promptVersion === "grade-v1");
    expect(row!.changed).toBeGreaterThan(0);
  });

  it("does nothing for a live exam, with the share at 0, or once checks give the real marks", async () => {
    expect((await mark("live")).shadow).toBeNull();
    h.share = 0;
    expect((await mark()).shadow).toBeNull();
    expect(h.calls).toEqual(["grading", "grading"]);
  });

  it("a model that is down or answers nonsense leaves the student's mark alone", async () => {
    h.checks = new Error("down");
    expect(await mark()).toMatchObject({ score: 1, status: "graded", shadow: null });
    h.checks = "{}";
    expect(await mark()).toMatchObject({ score: 1, status: "graded", shadow: { newScore: null } });
  });
});

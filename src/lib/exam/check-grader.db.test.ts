import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ on: 1, replies: [] as (string | Error)[], calls: [] as { model?: string; user: string; only?: string[] }[], notified: [] as string[] }));
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/community/notify", () => ({ notify: async (id: string, n: { kind: string }) => void (n.kind === "system" && h.notified.push(id)) }));
vi.mock("@/lib/settings", async (orig) => ({ ...(await orig<typeof import("@/lib/settings")>()), setting: async () => h.on }));
vi.mock("@/lib/ai", async (orig) => ({
  ...(await orig<typeof import("@/lib/ai")>()),
  completeJson: async (req: { model?: string; user: string }, only?: string[]) => {
    h.calls.push({ ...req, only });
    const r = h.replies.shift();
    if (r === undefined || r instanceof Error) throw r ?? new Error("no reply left");
    return { provider: only?.[0] ?? "gemini", model: req.model ?? "old-latest", text: r, latencyMs: 5, inputTokens: 10, outputTokens: 5, attempts: [] };
  },
}));

const TEXT = "পানি জমে জমি ডুবে গেলে তাকে বন্যা বলে";
const reply = (v: "met" | "not_met", o: { unsure?: boolean; evidence?: string } = {}) =>
  JSON.stringify({ checks: [{ id: "a", evidence: v === "met" ? (o.evidence ?? "তাকে বন্যা বলে") : "", verdict: v, reason: "কারণ", unsure: !!o.unsure }, { id: "b", evidence: "", verdict: "not_met", reason: "", unsure: false }], instructionInAnswer: false, feedback: "" });
const V1 = JSON.stringify({ criteria: [{ name: "ক", score: 1, maxScore: 2 }], score: 1, feedback: "ভালো", confidence: 0.9 });

describe.runIf(process.env.ITEST)("grade-v2 in the grading job (local Postgres, AI mocked)", { timeout: 60_000 }, () => {
  const id = `itest-v2-${Date.now()}`;
  let m: { db: typeof import("@/lib/db").db; s: typeof import("@/lib/db/schema"); job: typeof import("./service").processGradingJob; grader: typeof import("./check-grader") };
  let question: string;
  let rubric: string;

  const exam = async (mode: "live" | "practice") => (await m.db.insert(m.s.exams).values({ slug: `${id}-${Math.random()}`, title: id, mode, status: "open", createdBy: id }).returning({ id: m.s.exams.id }))[0].id;
  let n = 0;
  const answer = async (examId: string, text: string, o: { pinned?: string | null; age?: number } = {}) => {
    const rubrics = o.pinned === null ? undefined : { [question]: o.pinned ?? rubric };
    const [at] = await m.db.insert(m.s.examAttempts).values({ examId, userId: id, attemptNo: ++n, status: "grading", submittedAt: new Date(), expiresAt: new Date(), layout: { questions: [question], options: {}, rubrics }, maxScore: 2 }).returning();
    const [a] = await m.db.insert(m.s.attemptAnswers).values({ attemptId: at.id, questionId: question, status: "pending", maxScore: 2, response: { text } }).returning();
    await m.db.insert(m.s.gradingJobs).values({ answerId: a.id, createdAt: new Date(Date.now() - (o.age ?? 0)) });
    return a.id;
  };
  const read = async (answerId: string) => {
    const [a] = await m.db.select().from(m.s.attemptAnswers).where(eq(m.s.attemptAnswers.id, answerId));
    const [r] = await m.db.select().from(m.s.gradingResults).where(eq(m.s.gradingResults.answerId, answerId));
    const [j] = await m.db.select().from(m.s.gradingJobs).where(eq(m.s.gradingJobs.answerId, answerId));
    return { score: a.score, status: a.status, version: r?.promptVersion, remembered: r?.remembered, model: r?.model, job: j.status, tries: j.tries };
  };
  const mark = async (answerId: string, ...replies: (string | Error)[]) => {
    h.replies = replies;
    h.calls = [];
    return m.job(answerId);
  };

  beforeAll(async () => {
    m = { db: (await import("@/lib/db")).db, s: await import("@/lib/db/schema"), job: (await import("./service")).processGradingJob, grader: await import("./check-grader") };
    await m.db.insert(m.s.users).values({ id, name: "V2", email: `${id}@example.test` });
    question = (await m.db.insert(m.s.questions).values({ type: "written", evaluation: "ai", language: "bn", stem: id, marks: 2 }).returning({ id: m.s.questions.id }))[0].id;
    const criteria = [{ name: "ক", maxScore: 2, checks: [{ id: "a", text: "সংজ্ঞা", marks: 1 }, { id: "b", text: "উদাহরণ", marks: 1 }] }];
    rubric = (await m.db.insert(m.s.rubrics).values({ questionId: question, modelAnswer: "m", criteria, checksStatus: "approved" }).returning({ id: m.s.rubrics.id }))[0].id;
  });
  beforeEach(() => {
    h.on = 1;
    h.notified = [];
    vi.stubEnv("GRADING_MODEL", "gemini/fixed-1");
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await m.db.delete(m.s.exams).where(eq(m.s.exams.createdBy, id));
    await m.db.delete(m.s.questions).where(eq(m.s.questions.id, question));
    await m.db.delete(m.s.users).where(eq(m.s.users.id, id));
  });

  it("marks by checks, and an identical answer gets the same mark without a call", async () => {
    const e = await exam("practice");
    const a = await answer(e, TEXT);
    expect(await mark(a, reply("met"))).toBe("done");
    expect(h.calls).toMatchObject([{ model: "fixed-1", only: ["gemini"] }]);
    expect(await read(a)).toMatchObject({ score: 1, status: "graded", version: "grade-v2.1", remembered: false, model: "fixed-1", job: "done" });
    const b = await answer(e, ` ${TEXT}\n`);
    await mark(b);
    expect(h.calls).toHaveLength(0);
    expect(await read(b)).toMatchObject({ score: 1, status: "graded", remembered: true });

    // The teacher corrects one: identical answers follow from now on, marks already given stay.
    await m.grader.correctVerdict(m.db, b, 2);
    const c = await answer(e, TEXT);
    await mark(c);
    expect(await read(c)).toMatchObject({ score: 2, remembered: true });
    expect((await read(a)).score).toBe(1);
  });

  it("false evidence twice: no mark is made up, a teacher gets it", async () => {
    const a = await answer(await exam("practice"), `${TEXT} এক`);
    const bad = reply("met", { evidence: "খরা হলে ফসল নষ্ট হয়ে যায়" });
    await mark(a, bad, bad);
    expect(h.calls).toHaveLength(2);
    expect(h.calls[1].user).toContain("evidence for check a");
    expect(await read(a)).toMatchObject({ score: null, status: "needs_review", version: undefined, job: "failed" });
  });

  it("unsure: live gets a second look, and a teacher only when the two differ; practice goes on the list", async () => {
    const live = await exam("live");
    const a = await answer(live, `${TEXT} দুই`);
    await mark(a, reply("met", { unsure: true }), reply("met"));
    expect(await read(a)).toMatchObject({ score: 1, status: "graded" });
    const b = await answer(live, `${TEXT} তিন`);
    await mark(b, reply("met", { unsure: true }), reply("not_met"));
    expect(await read(b)).toMatchObject({ score: 1, status: "needs_review" });
    const c = await answer(await exam("practice"), `${TEXT} চার`);
    await mark(c, reply("met", { unsure: true }));
    expect(await read(c)).toMatchObject({ score: 1, status: "needs_review" });
    // A doubtful verdict is not remembered.
    expect(await m.db.$count(m.s.gradingVerdicts, eq(m.s.gradingVerdicts.questionId, question))).toBe(2);
  });

  it("a live exam keeps its first model, waits when that is down, warns once, then a teacher marks", async () => {
    const live = await exam("live");
    await mark(await answer(live, `${TEXT} পাঁচ`), reply("met"));
    vi.stubEnv("GRADING_MODEL", "gemini/fixed-2");
    const a = await answer(live, `${TEXT} ছয়`);
    expect(await mark(a, new Error("HTTP 503"))).toBe("waiting");
    expect(h.calls[0].model).toBe("fixed-1");
    expect(await read(a)).toMatchObject({ score: null, status: "pending", job: "queued", tries: 0 });
    expect(h.notified).toEqual([]);

    const late = [await answer(live, `${TEXT} সাত`, { age: 2 * 3_600_000 }), await answer(live, `${TEXT} আট`, { age: 2 * 3_600_000 })];
    for (const l of late) expect(await mark(l, new Error("HTTP 503"))).toBe("waiting");
    expect(h.notified.filter((x) => x === id)).toHaveLength(1);
    const old = await answer(live, `${TEXT} নয়`, { age: 7 * 3_600_000 });
    expect(await mark(old, new Error("HTTP 503"))).toBe("done");
    expect(await read(old)).toMatchObject({ score: null, status: "needs_review", job: "failed" });

    // Practice has no such rule: it uses the current model and the queue tries again.
    const p = await answer(await exam("practice"), `${TEXT} দশ`);
    await expect(mark(p, new Error("HTTP 503"))).rejects.toThrow("503");
    expect(h.calls[0].model).toBe("fixed-2");
  });

  it("everything else is marked by grade-v1, and a live exam begun with it stays with it", async () => {
    const live = await exam("live");
    const v1 = async (setup: () => void, pinned?: string | null, e = live) => {
      setup();
      const a = await answer(e, `${TEXT} এগারো ${n}`, { pinned });
      await mark(a, V1);
      expect(await read(a)).toMatchObject({ score: 1, version: "grade-v1", model: "old-latest" });
    };
    await v1(() => void (h.on = 0));
    await v1(() => void (h.on = 1)); // switched on halfway
    const practice = await exam("practice");
    await v1(() => vi.stubEnv("GRADING_MODEL", ""), undefined, practice);
    await v1(() => vi.stubEnv("GRADING_MODEL", "gemini/flash-latest"), undefined, practice);
    vi.stubEnv("GRADING_MODEL", "gemini/fixed-1");
    await v1(() => {}, null, practice); // an attempt from before rubrics were kept
    await m.db.update(m.s.rubrics).set({ checksStatus: "draft" }).where(eq(m.s.rubrics.id, rubric));
    await v1(() => {}, undefined, practice);
    await m.db.update(m.s.rubrics).set({ checksStatus: "approved" }).where(eq(m.s.rubrics.id, rubric));
  });

  it("uses the rubric of the attempt's start, not a newer one", async () => {
    const [newer] = await m.db.insert(m.s.rubrics).values({ questionId: question, version: 2, modelAnswer: "new", criteria: [{ name: "ক", maxScore: 2 }] }).returning();
    const { getPaper } = await import("./paper");
    const e = await exam("practice");
    await m.db.insert(m.s.examQuestions).values({ examId: e, questionId: question });
    expect((await getPaper(e))!.rubrics.get(question)).toBe(newer.id);
    const a = await answer(e, `${TEXT} বারো`);
    await mark(a, reply("met"));
    expect(await read(a)).toMatchObject({ version: "grade-v2.1", score: 1 });
    const used = await m.db.select({ r: m.s.gradingResults.rubricId }).from(m.s.gradingResults).where(and(inArray(m.s.gradingResults.answerId, [a])));
    expect(used).toEqual([{ r: rubric }]);
  });
});

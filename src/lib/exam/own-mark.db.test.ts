import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * Practice answers marked by the student's own AI, on a real database with that AI pretended: who may, what it
 * leaves out of every comparison, and that a failure leaves the answer waiting.
 */
const h = vi.hoisted(() => ({ may: true, on: 1, free: false, inLive: false, mine: [{ provider: "groq", model: "m1" }] as { provider: string; model: string }[], replies: [] as (string | Error)[], own: [] as { user: string; by: string }[], ours: 0 }));
vi.mock("server-only", () => ({}));
vi.mock("next/server", async (orig) => ({ ...(await orig<object>()), after: () => {} }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/community/notify", () => ({ notify: async () => {} }));
vi.mock("@/lib/settings", async (orig) => {
  const real = await orig<typeof import("@/lib/settings")>();
  return { ...real, setting: async (k: string) => (k === "grading.v2" ? h.on : real.setting(k as never)) };
});
vi.mock("@/lib/ai", async (orig) => ({ ...(await orig<object>()), completeJson: async () => { h.ours++; throw new Error("ours must not be asked"); } }));
vi.mock("@/lib/ai/markers", () => ({ mayMark: async (p: string, m: string) => h.may && p === "groq" && m === "m1" }));
vi.mock("./in-live", () => ({ inLiveExam: async () => h.inLive }));
vi.mock("./payer", async (orig) => ({ ...(await orig<object>()), freeToMark: async () => h.free }));
vi.mock("@/lib/ai/own", async (orig) => ({
  ...(await orig<object>()),
  ownMarkers: async () => h.mine,
  askOwnModel: async (_id: string, provider: string, model: string, r: { user: string }) => {
    h.own.push({ user: r.user, by: `${provider}/${model}` });
    const next = h.replies.shift();
    if (next === undefined || next instanceof Error) throw next ?? new Error("no reply left");
    return { provider, model, text: next, latencyMs: 5, inputTokens: 1, outputTokens: 1, attempts: [] };
  },
}));

const TEXT = "পানি জমে জমি ডুবে গেলে তাকে বন্যা বলে";
const reply = (evidence = "তাকে বন্যা বলে", unsure = false) => JSON.stringify({ checks: [{ id: "a", evidence, verdict: "met", reason: "", unsure }], instructionInAnswer: false, feedback: "" });

describe.runIf(process.env.ITEST)("marking with one's own AI (local Postgres)", { timeout: 60_000 }, () => {
  const id = `itest-own-mark-${Date.now()}`;
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let own: typeof import("./own-mark");
  let service: typeof import("./service");
  let question: string;
  let rubric: string;
  let bare: string;
  let n = 0;

  const attempt = async (o: { mode?: "live" | "practice"; text?: string; also?: boolean } = {}) => {
    const [e] = await db.insert(s.exams).values({ slug: `${id}-${++n}`, title: id, mode: o.mode ?? "practice", status: "open", createdBy: id }).returning({ id: s.exams.id });
    const qs = o.also ? [question, bare] : [question];
    const [at] = await db.insert(s.examAttempts).values({ examId: e.id, userId: id, attemptNo: 1, status: "grading", submittedAt: new Date(), expiresAt: new Date(), maxScore: qs.length, layout: { questions: qs, options: {}, rubrics: { [question]: rubric } } }).returning({ id: s.examAttempts.id });
    const answers = await db.insert(s.attemptAnswers).values(qs.map((questionId) => ({ attemptId: at.id, questionId, status: "waiting" as const, maxScore: 1, response: { text: o.text ?? `${TEXT} ${n}` } }))).returning({ id: s.attemptAnswers.id });
    return { exam: e.id, id: at.id, answer: answers[0].id, other: answers[1]?.id };
  };
  const press = async (at: string) => {
    const r = await own.markWithOwn(at, id);
    if ("error" in r) return r.error;
    for (const a of r.queued) await service.processGradingJob(a);
    return r.queued.length;
  };
  const look = async (a: { id: string; answer: string }) => {
    const [at] = await db.select().from(s.examAttempts).where(eq(s.examAttempts.id, a.id));
    const [ans] = await db.select().from(s.attemptAnswers).where(eq(s.attemptAnswers.id, a.answer));
    const [res] = await db.select().from(s.gradingResults).where(eq(s.gradingResults.answerId, a.answer));
    return { own: at.ownAi, state: at.status, total: at.totalScore, answer: ans.status, payer: res?.payer, by: res && `${res.provider}/${res.model}` };
  };

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    own = await import("./own-mark");
    service = await import("./service");
    await db.insert(s.users).values({ id, name: "Own mark", email: `${id}@example.invalid` });
    const qs = await db.insert(s.questions).values([id, `${id}-bare`].map((stem) => ({ type: "written" as const, evaluation: "ai" as const, language: "bn" as const, stem, marks: 1 }))).returning({ id: s.questions.id });
    [question, bare] = qs.map((q) => q.id);
    rubric = (await db.insert(s.rubrics).values({ questionId: question, modelAnswer: "m", criteria: [{ name: "ক", maxScore: 1, checks: [{ id: "a", text: "সংজ্ঞা", marks: 1 }] }], checksStatus: "approved" }).returning({ id: s.rubrics.id }))[0].id;
  });
  beforeEach(() => Object.assign(h, { may: true, on: 1, free: false, inLive: false, mine: [{ provider: "openai", model: "x" }, { provider: "groq", model: "m1" }], replies: [], own: [], ours: 0 }));
  afterAll(async () => {
    await db.delete(s.exams).where(eq(s.exams.createdBy, id));
    await db.delete(s.questions).where(inArray(s.questions.id, [question, bare]));
    await db.delete(s.users).where(eq(s.users.id, id));
  });

  it("marks what it may, and the result counts for nobody else", async () => {
    const a = await attempt();
    expect(await own.ownMarking({ id: a.id, userId: id }, 1)).toEqual({ n: 1, provider: "groq", model: "m1", failed: false });
    h.replies = [reply()];
    expect(await press(a.id)).toBe(1);
    expect(await look(a)).toEqual({ own: true, state: "graded", total: 1, answer: "graded", payer: "user", by: "groq/m1" });
    expect(h.own.map((c) => c.by)).toEqual(["groq/m1"]);
    expect(h.ours).toBe(0);
    // Nothing of theirs is remembered for others.
    expect(await db.select().from(s.gradingVerdicts).where(eq(s.gradingVerdicts.questionId, question))).toHaveLength(0);
    const { examStats, leaderboard, rankOf } = await import("./stats");
    expect((await examStats(a.exam)).attempts).toBe(0);
    expect(await leaderboard(a.exam)).toEqual([]);
    expect((await rankOf(a.exam, "somebody", 0, 0)).of).toBe(1);
    const { bestQuizPct, quizScores } = await import("@/lib/courses");
    expect(await bestQuizPct(id, a.exam)).toBeNull();
    expect((await quizScores(id, [a.exam])).size).toBe(0);
    // Pressed again: nothing left to do.
    expect(await press(a.id)).toBe("not_found");
  });

  it("an unsure verdict is no teacher's work", async () => {
    const a = await attempt();
    h.replies = [reply(undefined, true)];
    await press(a.id);
    expect((await look(a)).answer).toBe("graded");
  });

  it("only questions with approved checks; the rest keep waiting for credits", async () => {
    const a = await attempt({ also: true });
    h.replies = [reply()];
    expect(await press(a.id)).toBe(1);
    expect(await look(a)).toMatchObject({ own: true, state: "grading", answer: "graded" });
    expect((await look({ id: a.id, answer: a.other! })).answer).toBe("waiting");
  });

  it("is closed for an untested model, with the switch off, during a live exam, and for what we pay for", async () => {
    const a = await attempt();
    for (const [o, out] of [[{ may: false }, "not_found"], [{ on: 0 }, "not_found"], [{ mine: [] }, "not_found"], [{ inLive: true }, "exam"], [{ free: true }, "not_found"]] as const) {
      Object.assign(h, { may: true, on: 1, free: false, inLive: false, mine: [{ provider: "groq", model: "m1" }] }, o);
      expect(await press(a.id), JSON.stringify(o)).toBe(out);
    }
    Object.assign(h, { free: false, mine: [{ provider: "groq", model: "m1" }] });
    expect(await own.markWithOwn(a.id, "somebody-else")).toEqual({ error: "not_found" });
    const live = await attempt({ mode: "live" });
    h.replies = [reply()];
    await press(live.id);
    expect(await look(live)).toMatchObject({ own: false, answer: "waiting" });
    expect(h.own).toHaveLength(0);
  });

  it("a failure leaves the answer waiting, never lost or a zero, and it can be tried again", async () => {
    const a = await attempt();
    h.replies = [new Error("key")];
    await press(a.id);
    expect(await look(a)).toMatchObject({ own: false, state: "grading", answer: "waiting" });
    expect((await own.ownMarking({ id: a.id, userId: id }, 1))?.failed).toBe(true);
    // Proof that isn't in the answer, twice: no mark is made up.
    h.replies = [reply("এ কথা উত্তরে কোথাও লেখা নেই"), reply("এ কথা উত্তরে কোথাও লেখা নেই")];
    await press(a.id);
    expect((await look(a)).answer).toBe("waiting");
    h.replies = [reply()];
    await press(a.id);
    expect(await look(a)).toMatchObject({ own: true, answer: "graded", total: 1 });
  });

  it("busy is tried again; an answer we marked before keeps our mark, and counts", async () => {
    const a = await attempt({ text: `${TEXT} ব্যস্ত` });
    const r = await own.markWithOwn(a.id, id);
    const [job] = "queued" in r ? r.queued : [];
    h.replies = [Object.assign(new Error("limit"), { retryable: true })];
    await expect(service.processGradingJob(job)).rejects.toThrow();
    expect((await look(a)).answer).toBe("pending");
    h.replies = [reply()];
    await service.processGradingJob(job);
    expect(await look(a)).toMatchObject({ own: true, answer: "graded" });

    const b = await attempt({ text: `${TEXT} আগের` });
    const { verdictKey } = await import("@/lib/grading/grade-v2");
    const input = { language: "bn", stem: id, modelAnswer: "m", keyPoints: [], criteria: [], answer: `${TEXT} আগের` };
    await db.insert(s.gradingVerdicts).values({ key: await verdictKey({ questionId: question, rubricVersion: 1, maxScore: 1 }, input), questionId: question, score: 0.5, feedback: "", provider: "gemini", model: "ours" });
    await press(b.id);
    expect(await look(b)).toMatchObject({ own: false, total: 0.5, payer: "platform", by: "gemini/ours" });
  });
});

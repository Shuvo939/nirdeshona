import { and, eq, inArray, like, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type Ask = { user: string; feature?: string };
const h = vi.hoisted(() => ({ to: 0, batch: false, sent: [] as string[], calls: [] as string[], answer: (_q: Ask) => "" as string | Error }));
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/settings", async (orig) => ({ ...(await orig<typeof import("@/lib/settings")>()), setting: async () => h.to }));
vi.mock("@/lib/ai/batch", async (orig) => ({
  ...(await orig<typeof import("@/lib/ai/batch")>()),
  batchReady: () => h.batch,
  openBatches: async () => [],
  sendBatch: async (kind: string) => { h.sent.push(kind); throw new Error("HTTP 400 FAILED_PRECONDITION"); },
}));
vi.mock("@/lib/ai", async (orig) => ({
  ...(await orig<typeof import("@/lib/ai")>()),
  completeJson: async (req: Ask) => {
    h.calls.push(req.feature ?? "");
    const text = h.answer(req);
    if (text instanceof Error) throw text;
    return { provider: "gemini", model: "fake-1", text, latencyMs: 5, inputTokens: 1, outputTokens: 1, attempts: [] };
  },
}));

const WHY = "ঢাকা বাংলাদেশের রাজধানী, কারণ সংবিধানে একে রাজধানী বলা হয়েছে। চট্টগ্রাম বন্দরনগরী আর সিলেট চায়ের জন্য পরিচিত, রাজধানী নয়।";
const TAG = "EXPLAIN-ITEST";

describe.runIf(process.env.ITEST)("explanations made by AI (local Postgres, AI mocked)", { timeout: 60_000 }, () => {
  const by = `itest-ex-${Date.now()}`;
  let db: typeof import("@/lib/db").db;
  let s: typeof import("@/lib/db/schema");
  let x: typeof import("./explain");
  let ids: string[] = [];

  /** Both steps for every question in the ask; `say` is the option it finds right. */
  const ai = (say: string) => (q: Ask) => {
    const n = (q.user.match(new RegExp(TAG, "g")) ?? []).length;
    const each = (f: (i: number) => object) => JSON.stringify({ items: Array.from({ length: n }, (_, i) => f(i + 1)) });
    return q.feature === "explain-solve" ? each((i) => ({ n: i, answer: say, sure: 0.9, problem: "" })) : each((i) => ({ n: i, explanation: WHY }));
  };
  const rows = async () => (await db.select().from(s.questionExplanations).where(inArray(s.questionExplanations.questionId, ids))).sort((a, b) => ids.indexOf(a.questionId) - ids.indexOf(b.questionId));
  const shown = async (id: string) => (await db.select({ t: s.questions.explanation }).from(s.questions).where(eq(s.questions.id, id)))[0]!.t;
  const make = async (n: number) => {
    const made = await db.insert(s.questions).values(Array.from({ length: n }, (_, i) => ({ type: "mcq_single" as const, evaluation: "rule" as const, language: "bn" as const, stem: `${TAG} বাংলাদেশের রাজধানী কোনটি? (${i})`, marks: 1, status: "active" as const, createdAt: new Date(Date.UTC(2001, 0, 1, 0, 0, i)) }))).returning({ id: s.questions.id });
    ids = made.map((m) => m.id);
    await db.insert(s.questionOptions).values(ids.flatMap((questionId) => ["ঢাকা", "চট্টগ্রাম", "সিলেট"].map((text, sort) => ({ questionId, text, sort, isCorrect: sort === 0 }))));
  };
  const drop = async () => void (await db.delete(s.questions).where(like(s.questions.stem, `${TAG}%`)));

  beforeAll(async () => {
    db = (await import("@/lib/db")).db;
    s = await import("@/lib/db/schema");
    x = await import("./explain");
    await db.insert(s.users).values({ id: by, name: "Ex", email: `${by}@example.test` });
    await drop();
    // Everything else in the local database stays out of it.
    await db.execute(sql`insert into question_explanations (question_id, state, basis, version) select id, 'rejected', 'itest', 'itest' from questions on conflict do nothing`);
  });
  beforeEach(async () => {
    await drop();
    await db.delete(s.aiBatches).where(and(like(s.aiBatches.kind, "explain:%"), eq(s.aiBatches.name, "refused")));
    Object.assign(h, { to: 100_000, batch: false, sent: [], calls: [], answer: ai("1") });
  });
  afterAll(async () => {
    await drop();
    await db.delete(s.aiBatches).where(and(like(s.aiBatches.kind, "explain:%"), eq(s.aiBatches.name, "refused")));
    await db.delete(s.questionExplanations).where(eq(s.questionExplanations.version, "itest"));
    await db.delete(s.users).where(eq(s.users.id, by));
  });

  it("solves, writes a draft, and only an approval puts it into the question", async () => {
    await make(5);
    expect(await x.explainRun()).toEqual({ settled: 10, way: "calls" });
    expect(h.calls).toEqual(["explain-solve", "explain-solve", "explain", "explain"]);
    expect((await rows()).map((r) => r.state)).toEqual(Array(5).fill("draft"));
    expect(await shown(ids[0]!)).toBeNull();
    expect((await x.explainList({ tab: "draft", page: 1, per: 2 })).total).toBe(5);

    expect(await x.approveExplanations([ids[0]!], by, "শিক্ষকের বদলানো লেখা।")).toBe(1);
    expect(await x.approveExplanations(ids, by)).toBe(4);
    expect(await shown(ids[0]!)).toBe("শিক্ষকের বদলানো লেখা।");
    expect(await shown(ids[1]!)).toBe(WHY);
    expect((await db.select().from(s.questionRevisions).where(eq(s.questionRevisions.questionId, ids[0]!))).length).toBe(1);
    // Twice does nothing more.
    expect(await x.approveExplanations(ids, by)).toBe(0);
  });

  it("another answer than ours goes to a person, without an explanation", async () => {
    await make(1);
    h.answer = ai("2");
    await x.explainRun();
    expect((await rows())[0]).toMatchObject({ state: "key", solved: "চট্টগ্রাম", text: null });
    expect(h.calls).toEqual(["explain-solve"]);
    expect(await x.approveExplanations(ids, by)).toBe(0);
    expect(await x.goOnExplaining(ids, by)).toBe(1);
    await x.explainRun();
    expect((await rows())[0]!.state).toBe("draft");
  });

  it("goes on by calls when Google takes no batch, and doesn't ask for one again for days", async () => {
    await make(1);
    h.batch = true;
    expect((await x.explainRun()).way).toBe("calls");
    expect(h.sent).toEqual(["explain:solve"]);
    expect((await rows())[0]!.state).toBe("draft");
    await x.explainRun();
    expect(h.sent).toHaveLength(1);
    expect((await x.explainCounts()).refused).toContain("FAILED_PRECONDITION");
  });

  it("stops at the number set, and altogether at 0", async () => {
    await make(3);
    h.to = 0;
    expect(await x.explainRun()).toEqual({ settled: 0, way: "off" });
    const [have] = await db.select({ n: sql<number>`count(*)::int` }).from(s.questionExplanations);
    h.to = have!.n + 2;
    await x.explainRun();
    expect(await rows()).toHaveLength(2);
  });

  it("begins anew when the question changes, before or after the draft", async () => {
    await make(1);
    await x.explainRun();
    await db.update(s.questionOptions).set({ text: "খুলনা" }).where(and(eq(s.questionOptions.questionId, ids[0]!), eq(s.questionOptions.sort, 2)));
    await db.update(s.questions).set({ updatedAt: new Date() }).where(eq(s.questions.id, ids[0]!));
    expect(await x.approveExplanations(ids, by)).toBe(0);
    h.answer = ai("2");
    await x.explainRun();
    expect((await rows())[0]!.state).toBe("key");
  });

  it("no answer costs the question no try; a bad one three times is enough", async () => {
    await make(1);
    h.answer = () => new Error("busy");
    await x.explainRun();
    expect((await rows())[0]).toMatchObject({ state: "solve", tries: 0, sentAt: null });
    h.answer = () => "no";
    for (let i = 0; i < 4; i++) await x.explainRun();
    expect((await rows())[0]).toMatchObject({ state: "failed", tries: 3 });
  });

  it("waits while answers are to be marked", async () => {
    await make(1);
    const [exam] = await db.insert(s.exams).values({ slug: by, title: by, mode: "practice", status: "open", createdBy: by }).returning();
    const [at] = await db.insert(s.examAttempts).values({ examId: exam!.id, userId: by, attemptNo: 1, status: "grading", expiresAt: new Date(), layout: { questions: [ids[0]!], options: {} } }).returning();
    const [a] = await db.insert(s.attemptAnswers).values({ attemptId: at!.id, questionId: ids[0]!, status: "pending", maxScore: 1 }).returning();
    await db.insert(s.gradingJobs).values({ answerId: a!.id });
    expect((await x.explainRun()).way).toBe("marking");
    expect(h.calls).toEqual([]);
    await db.delete(s.exams).where(eq(s.exams.id, exam!.id));
  });
});

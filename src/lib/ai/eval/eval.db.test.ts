import { inArray, like } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { markingFixtures } from "./jobs";

/*
 * A whole model test on a real database, the AI pretended: it goes on step by step, can be stopped, waits when the
 * company is busy, and made-up samples never open marking.
 */
vi.mock("server-only", () => ({}));
vi.mock("next/server", async (orig) => ({ ...(await orig<object>()), after: () => {} }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
const h = vi.hoisted(() => ({ reply: (r: { user: string; model?: string }): string => r.user.slice(0, 0), calls: 0 }));
vi.mock("@/lib/ai", async (orig) => ({
  ...(await orig<object>()),
  configuredProviders: () => ["gemini"],
  completeJson: async (r: { user: string; model?: string }) => {
    h.calls++;
    return { text: h.reply(r), provider: "gemini", model: r.model, latencyMs: 1, inputTokens: 10, outputTokens: 5 };
  },
}));

const jobs = markingFixtures();
/** Answers exactly as the sample expects, with the whole answer as proof. */
function right(r: { user: string }): string {
  const job = jobs.find((j) => r.user.startsWith(j.request.user))!;
  const answer = /<student_answer>\n([\s\S]*?)\n<\/student_answer>/.exec(job.request.user)![1];
  return JSON.stringify({ checks: Object.entries(job.expected).map(([id, verdict]) => ({ id, verdict, evidence: verdict === "not_met" ? "" : answer, reason: "", unsure: false })), instructionInAnswer: false, feedback: "" });
}

describe.runIf(process.env.ITEST)("the model test (local Postgres, AI pretended)", { timeout: 90_000 }, () => {
  const tag = `itest-${Date.now()}`;
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let e: typeof import("./index");
  let m: typeof import("@/lib/ai/markers");
  const start = async (model: string) => {
    const r = await e.startRun({ provider: "gemini", model: `${tag}-${model}`, tool: "marking", origin: "fixture" }, null);
    if ("error" in r) throw new Error(r.error);
    return r.id;
  };
  const toEnd = async (id: string) => {
    for (let i = 0; i < 60; i++) if ((await e.stepRun(id, false)) === "done") return (await e.runDetail(id))!;
    throw new Error("never ends");
  };
  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    e = await import("./index");
    m = await import("@/lib/ai/markers");
  });
  beforeEach(() => {
    h.calls = 0;
    h.reply = right;
  });
  afterEach(() => void vi.useRealTimers());
  afterAll(async () => {
    await db.delete(s.aiEvalRuns).where(like(s.aiEvalRuns.model, `${tag}%`));
  });

  it("reads every sample three times and adds up the numbers", async () => {
    const { run, items } = await toEnd(await start("good"));
    expect(items).toHaveLength(jobs.length * 3);
    expect(run).toMatchObject({ status: "done", done: jobs.length * 3, passed: true, passedSubjects: [], numbers: { valid: 1, agree: 1, close: 1, bias: 0, same: 1 } });
    // Made-up samples say nothing about real marking.
    expect(await m.mayMark("gemini", run.model)).toBe(false);
  });

  it("fails a model that finds everything met, or invents its proof", async () => {
    h.reply = (r) => right(r).replaceAll('"not_met","evidence":""', '"met","evidence":"never written by anyone"');
    const { run } = await toEnd(await start("bad"));
    expect(run.passed).toBe(false);
    expect(run.numbers!.valid).toBeLessThan(0.98);
  });

  it("waits when the company is busy, ends when the model doesn't exist, and can be stopped", async () => {
    const { AiError } = await import("@/lib/ai");
    vi.useFakeTimers({ toFake: ["setTimeout"], shouldAdvanceTime: true, advanceTimeDelta: 500 });
    const busy = await start("busy");
    h.reply = () => { throw new AiError("429", true); };
    expect(await e.stepRun(busy, false)).toBe("more");
    expect((await e.runDetail(busy))!.run).toMatchObject({ status: "running", done: 0 });
    h.reply = right;
    await e.stepRun(busy, false);
    expect((await e.runDetail(busy))!.run.done).toBe(12);
    await e.stopRun(busy);
    h.calls = 0;
    expect(await e.stepRun(busy, false)).toBe("done");
    expect(h.calls).toBe(0);

    const gone = await start("gone");
    h.reply = () => { throw new AiError("404", false); };
    expect(await e.stepRun(gone, false)).toBe("done");
    expect((await e.runDetail(gone))!.run.status).toBe("stopped");
  });

  it("refuses a moving name", async () => {
    expect(await e.startRun({ provider: "gemini", model: "gemini-flash-lite-latest", tool: "marking", origin: "fixture" }, null)).toHaveProperty("error");
  });

  it("opens marking by the latest test on teachers' answers with today's prompt", async () => {
    const model = `${tag}-t`;
    const { CHECKS_PROMPT_VERSION } = await import("@/lib/grading/grade-v2");
    const row = (o: object) => ({ provider: "groq", model, tool: "marking", promptVersion: CHECKS_PROMPT_VERSION, origin: "teacher" as const, status: "done" as const, total: 1, ...o });
    const ids: string[] = [];
    const add = async (o: object) => {
      ids.push((await db.insert(s.aiEvalRuns).values(row(o)).returning({ id: s.aiEvalRuns.id }))[0].id);
      m.forgetMarkers();
    };
    await add({ passed: true, passedSubjects: ["ict"], promptVersion: "grade-v2.0" });
    expect(await m.mayMark("groq", model)).toBe(false);
    await add({ passed: true, passedSubjects: ["ict"] });
    expect([await m.mayMark("groq", model), await m.mayMark("groq", model, "ict"), await m.mayMark("groq", model, "bangla"), await m.mayMark("openai", model)]).toEqual([true, true, false, false]);
    await add({ passed: false, passedSubjects: [], createdAt: new Date(Date.now() + 1000) });
    expect(await m.mayMark("groq", model, "ict")).toBe(false);
    await db.delete(s.aiEvalRuns).where(inArray(s.aiEvalRuns.id, ids));
  });
});

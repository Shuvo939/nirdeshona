import { describe, expect, it } from "vitest";

import { checksProblem } from "@/lib/grading/checks";
import { quoted } from "@/lib/grading/evidence";

import { readOnce, type EvalJob } from "./engine";
import { MARKING_FIXTURES } from "./fixtures-marking";
import { EVAL_TOOLS, fixtureInput, markingFixtures, markOf, toolJobs } from "./jobs";
import { baseline, isHoldout, markingShortfalls, numbersOf, subjectsPassed, type EvalItem, type EvalLimits } from "./metrics";

const LIMITS: EvalLimits = { agree: 0.9, close: 0.9, baseClose: 0.9, bias: 0.25, valid: 0.98, same: 0.95, samples: 4, perSubject: 2, tool: 0.95 };
const item = (sample: string, score: number, expectedScore: number, o: Partial<EvalItem> = {}): EvalItem => ({
  sample,
  repeat: 0,
  subject: "bangla",
  valid: true,
  firstTry: true,
  verdicts: { a: score ? "met" : "not_met" },
  expected: { a: expectedScore ? "met" : "not_met" },
  score,
  expectedScore,
  ...o,
});

describe("samples", () => {
  it("a hundred written answers with sound checks and a verdict for each", () => {
    const jobs = markingFixtures();
    expect(jobs).toHaveLength(100);
    expect(new Set(jobs.map((j) => j.key)).size).toBe(100);
    for (const f of MARKING_FIXTURES) {
      const input = fixtureInput(f, "x");
      expect(checksProblem(input.criteria, input.criteria[0].maxScore)).toBeNull();
      for (const a of f.answers) {
        expect(a.v).toHaveLength(f.checks.length);
        [...a.v].forEach((v, i) => expect(v !== "p" || !!f.checks[i].partialWhen).toBe(true));
      }
    }
  });
  it("at least twenty for every other tool, each with its own name", () => {
    for (const tool of EVAL_TOOLS) {
      if (tool === "marking") continue;
      const jobs = toolJobs(tool);
      expect(jobs.length, tool).toBeGreaterThanOrEqual(20);
      expect(new Set(jobs.map((j) => j.key)).size, tool).toBe(jobs.length);
      for (const j of jobs) expect(j.request.user.length).toBeGreaterThan(0);
    }
  });
  it("a reply that follows the teacher's verdicts gets the expected mark", () => {
    const job = markingFixtures()[0];
    const text = JSON.stringify({ checks: job.criteria[0].checks!.map((c) => ({ id: c.id, evidence: job.expected[c.id] === "not_met" ? "" : "সবুজ উদ্ভিদ সূর্যের আলো", verdict: job.expected[c.id], reason: "", unsure: false })), instructionInAnswer: false, feedback: "" });
    expect(quoted("সবুজ উদ্ভিদ সূর্যের আলো", MARKING_FIXTURES[0].answers[0].a)).toBe(true);
    const r = job.read(text);
    expect(markOf(job, r.value!)).toEqual({ verdicts: job.expected, score: job.expectedScore });
  });
});

describe("one reading", () => {
  const job: EvalJob<string> = { key: "k", subject: "s", request: { system: "", user: "ask", temperature: 0, maxOutputTokens: 1, schema: { type: "string" } }, read: (t) => (t === "good" ? { value: t, problems: [] } : t === "long" ? { value: t, problems: [{ code: "long", say: "shorter", minor: true }] } : { value: null, problems: [{ code: "bad", say: "fix it" }] }) };
  const run = async (...replies: string[]) => {
    const asked: string[] = [];
    const r = await readOnce(job, async (q) => {
      asked.push(q.user);
      return { text: replies[asked.length - 1], inputTokens: 10, outputTokens: 5 };
    });
    return { ...r, asked };
  };
  it("good at once", async () => expect(await run("good")).toMatchObject({ valid: true, firstTry: true, inputTokens: 10 }));
  it("one retry, told why; its tokens count too", async () => {
    const r = await run("x", "good");
    expect(r).toMatchObject({ valid: true, firstTry: false, problems: ["bad"], inputTokens: 20 });
    expect(r.asked[1]).toContain("fix it");
  });
  it("twice wrong is unusable, and there is no third call", async () => {
    const r = await run("x", "y");
    expect(r).toMatchObject({ valid: false, value: null });
    expect(r.asked).toHaveLength(2);
  });
  it("a matter of form keeps the first answer", async () => expect(await run("long", "y")).toMatchObject({ valid: true, value: "long" }));
});

describe("numbers", () => {
  it("shares, bias and repeats", () => {
    const n = numbersOf([item("a", 1, 1), item("a", 1, 1, { repeat: 1 }), item("b", 0, 1), item("b", 1, 1, { repeat: 1 })]);
    expect(n).toMatchObject({ samples: 2, valid: 1, agree: 0.75, close: 0.75, bias: -0.25, same: 0.5 });
  });
  it("an unusable reading is not a zero, but it counts against the model", () => {
    const n = numbersOf([item("a", 1, 1), item("a", 0, 1, { repeat: 1, valid: false, score: null, verdicts: null })]);
    expect(n).toMatchObject({ valid: 0.5, close: 1, same: 0 });
  });
  it("passing needs every limit, and enough samples", () => {
    const good = numbersOf(["a", "b", "c", "d"].flatMap((s) => [item(s, 1, 1), item(s, 1, 1, { repeat: 1 })]));
    expect(markingShortfalls(good, LIMITS)).toEqual([]);
    expect(markingShortfalls(good, { ...LIMITS, samples: 5 })).toHaveLength(1);
    expect(markingShortfalls({ ...good, bias: 0.3 }, LIMITS)).toHaveLength(1);
    expect(markingShortfalls({ ...good, baseClose: 0.5 }, LIMITS)).toHaveLength(1);
    expect(markingShortfalls({ ...good, same: null }, LIMITS)).toHaveLength(1);
  });
  it("passes in one subject only", () => {
    const of = (subject: string, right: boolean) => ["1", "2"].flatMap((s) => [0, 1].map((repeat) => item(subject + s, right ? 1 : 0, 1, { subject, repeat })));
    const bangla = of("bangla", true);
    const math = of("math", false);
    expect(subjectsPassed(numbersOf([...bangla, ...math]), { bangla: numbersOf(bangla), math: numbersOf(math) }, LIMITS)).toEqual(["bangla"]);
  });
  it("our own model's middle mark is what others are compared with", () => {
    const base = baseline([item("a", 1, 1), item("a", 0, 1, { repeat: 1 }), item("a", 1, 1, { repeat: 2 })]);
    expect(base.get("a")).toBe(1);
    expect(numbersOf([item("a", 0, 1)], base).baseClose).toBe(0);
  });
  it("about a fifth is kept aside, always the same ones", () => {
    const keys = Array.from({ length: 1000 }, (_, i) => `sample-${i}`);
    const n = keys.filter(isHoldout).length;
    expect(n).toBeGreaterThan(150);
    expect(n).toBeLessThan(250);
  });
});

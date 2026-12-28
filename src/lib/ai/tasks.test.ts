import { describe, expect, it } from "vitest";

import { chainWith, cleanStep, GPT_OSS, isTask, TASK_IDS, TASKS } from "./tasks";
import { verdictOf } from "./verdict";
import { isAccountTrouble, isRetired, workersInput, workersText } from "./workers";

describe("which AI does which job", () => {
  it("never offers marking, or a person's paid tools, to Workers AI", () => {
    for (const id of ["grading", "writing", "tutor", "pdf", "summary", "quizmaker", "coach", "qgen", "article-translation"] as const) {
      expect(TASKS[id].allowed).toEqual(["gemini"]);
      expect(cleanStep(id, "workers-ai", GPT_OSS)).toBeNull();
    }
  });
  it("answers help and translations on Workers AI first, then Gemini", () => {
    for (const id of ["support", "translation"] as const) expect(chainWith(id).map((s) => s.provider)).toEqual(["workers-ai", "gemini"]);
  });
  it("puts the owner's choice first and keeps the usual ones behind it", () => {
    expect(chainWith("support", { provider: "gemini", model: "gemini-3.1-flash-lite" }).map((s) => s.model)).toEqual(["gemini-3.1-flash-lite", GPT_OSS, null]);
    expect(chainWith("support", { provider: "gemini", model: null })).toHaveLength(2);
    // A choice that isn't allowed any more is ignored.
    expect(chainWith("grading", { provider: "workers-ai", model: GPT_OSS })).toEqual([{ provider: "gemini", model: null }]);
  });
  it("takes only well-formed names of the two providers in use", () => {
    expect(cleanStep("support", "deepseek", "deepseek-chat")).toBeNull();
    expect(cleanStep("support", "gemini", "https://evil.example/x")).toBeNull();
    expect(cleanStep("support", "workers-ai", "")).toBeNull();
    expect(cleanStep("support", "workers-ai", "@cf/openai/gpt-oss-120b")).toEqual({ provider: "workers-ai", model: "@cf/openai/gpt-oss-120b" });
  });
  it("has ceilings for every job", () => {
    for (const id of TASK_IDS) expect(TASKS[id].timeoutMs * TASKS[id].maxInputChars * TASKS[id].maxOutputTokens, id).toBeGreaterThan(0);
    expect(isTask("toString")).toBe(false);
  });
});

describe("Workers AI replies", () => {
  it("reads both shapes", () => {
    expect(workersText({ choices: [{ message: { content: " hi " }, finish_reason: "stop" }], usage: { neurons: 12.5, prompt_tokens: 3 } })).toMatchObject({ text: "hi", cut: false, neurons: 12.5, inputTokens: 3 });
    expect(workersText({ response: "hello" }).text).toBe("hello");
    expect(workersText({ response: { severity: 0 } }).text).toBe('{"severity":0}');
  });
  it("never takes the thinking for the answer", () => {
    expect(workersText({ choices: [{ message: { content: null, reasoning: "secret", reasoning_content: "secret" }, finish_reason: "length" }] })).toMatchObject({ text: "", cut: true });
    expect(workersText(null).text).toBe("");
  });
  it("leaves room for thinking and keeps it short", () => {
    expect(workersInput(GPT_OSS, { system: "s", user: "u", maxOutputTokens: 60 })).toMatchObject({ max_tokens: 1200, reasoning_effort: "low" });
    expect(workersInput("@cf/meta/llama-4-scout-17b-16e-instruct", { system: "s", user: "u", maxOutputTokens: 60 })).toMatchObject({ max_tokens: 60 });
  });
  it("tells a retired model and account trouble from an ordinary fault", () => {
    expect(isRetired(410, "")).toBe(true);
    expect(isRetired(null, "InferenceUpstreamError: 410 model is deprecated")).toBe(true);
    expect(isRetired(null, "internal server error")).toBe(false);
    expect(isAccountTrouble("you have used up your daily free allocation of 10,000 neurons")).toBe(true);
    expect(isAccountTrouble("3040: Capacity temporarily exceeded")).toBe(false);
  });
});

it("a model passes at 95% with 9 of 10 answers in 6 seconds", () => {
  const rows = (bad: number, slow: number) => Array.from({ length: 20 }, (_, i) => ({ id: String(i), said: "", problem: i < bad ? "x" : null, ms: i < slow ? 9000 : 900 }));
  expect(verdictOf(rows(1, 2)).pass).toBe(true);
  expect(verdictOf(rows(2, 0)).pass).toBe(false);
  expect(verdictOf(rows(0, 3)).pass).toBe(false);
});

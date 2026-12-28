import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GPT_OSS } from "./tasks";

vi.mock("server-only", () => ({}));
const run = vi.fn();
vi.mock("@/lib/env", () => ({ env: (k: string) => process.env[k], bindings: () => ({ AI: { run } }) }));

const ask = { system: "s", user: "u", log: false };
const said = (content: string) => ({ choices: [{ message: { content }, finish_reason: "stop" }], usage: { neurons: 9 } });
const gemini = vi.fn(async () => Response.json({ candidates: [{ content: { parts: [{ text: "from gemini" }] } }] }));

describe("the next model answers when one can't", () => {
  let ai: typeof import("./index");
  beforeEach(async () => {
    vi.resetModules();
    run.mockReset();
    gemini.mockClear();
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubEnv("AI_PROVIDERS", "gemini");
    vi.stubGlobal("fetch", gemini);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    ai = await import("./index");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses Workers AI for help, and counts its neurons", async () => {
    run.mockResolvedValue(said("ok"));
    const r = await ai.completeJson({ ...ask, feature: "support" });
    expect(r).toMatchObject({ provider: "workers-ai", model: GPT_OSS, text: "ok", neurons: 9 });
    expect(gemini).not.toHaveBeenCalled();
  });

  it("goes on when a reply fails the caller's check, or only holds thinking", async () => {
    run.mockResolvedValue(said("bad"));
    expect((await ai.completeJson({ ...ask, feature: "support", accept: (t) => (t === "bad" ? "wrong" : null) })).text).toBe("from gemini");
    run.mockResolvedValue({ choices: [{ message: { content: "", reasoning: "hidden" }, finish_reason: "length" }] });
    const r = await ai.completeJson({ ...ask, feature: "support" });
    expect(r.text).toBe("from gemini");
    expect(JSON.stringify(r)).not.toContain("hidden");
    // Neither rests the model; the cut one was asked again with more room.
    expect(run).toHaveBeenCalledTimes(3);
  });

  it("a retired model rests, the others on the account don't", async () => {
    run.mockRejectedValueOnce(new Error("410: this model is deprecated"));
    const r = await ai.completeJson({ ...ask, feature: "translation" });
    expect(r.provider).toBe("gemini");
    expect(r.attempts[0]).toMatchObject({ status: 410, ok: false });
    await ai.completeJson({ ...ask, feature: "translation" });
    expect(run).toHaveBeenCalledTimes(1);
    run.mockResolvedValue({ response: '{"severity":0,"categories":[]}' });
    expect(await ai.aiTextSafety("hello")).toEqual({ severity: 0, categories: [] });
  });

  it("a fault of the safety model doesn't stop translation", async () => {
    run.mockRejectedValueOnce(new Error("internal error"));
    expect(await ai.aiTextSafety("hello")).toBeNull();
    run.mockResolvedValue(said("ok"));
    expect((await ai.completeJson({ ...ask, feature: "translation" })).provider).toBe("workers-ai");
  });

  it("trouble with the account rests all of Workers AI", async () => {
    run.mockRejectedValueOnce(new Error("4006: you have used up your daily free allocation of neurons"));
    await ai.completeJson({ ...ask, feature: "support" });
    expect(await ai.aiTextSafety("hello")).toBeNull();
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("marking never goes to Workers AI", async () => {
    run.mockResolvedValue(said("ok"));
    expect((await ai.completeJson({ ...ask, feature: "grading" })).provider).toBe("gemini");
    expect(run).not.toHaveBeenCalled();
  });

  it("a full minute met by a big job doesn't stop a learner or marking", async () => {
    gemini.mockResolvedValueOnce(new Response("quota: retry in 30s", { status: 429 }));
    await expect(ai.completeJson({ ...ask, feature: "qgen" })).rejects.toThrow("429");
    await expect(ai.completeJson({ ...ask, feature: "qgen" })).rejects.toThrow("resting");
    expect((await ai.completeJson({ ...ask, feature: "tutor" })).text).toBe("from gemini");
    expect((await ai.completeJson({ ...ask, feature: "grading" })).text).toBe("from gemini");
  });
});

import { describe, expect, it } from "vitest";

import { isChatModel, modelName, OWN, ownCaps, ownError, scrub, seesPictures, SUGGESTED, SUGGESTED_KEYS, suggestionFor, type OwnProvider } from "./own-rules";

describe("one's own AI: what a failure means", () => {
  it.each([
    [401, '{"error":{"message":"Incorrect API key provided: sk-abc"}}', "key"],
    [400, '{"error":{"message":"API key not valid. Please pass a valid API key."}}', "key"],
    [402, '{"error":{"message":"Insufficient credits"}}', "credit"],
    [403, '{"error":{"message":"Key limit exceeded (total limit)"}}', "credit"],
    [429, '{"error":{"code":"insufficient_quota"}}', "credit"],
    [429, '{"error":{"message":"Rate limit exceeded: free-models-per-min"}}', "limit"],
    [404, '{"error":{"message":"No endpoints found matching your data policy"}}', "policy"],
    [404, '{"error":{"message":"model not found"}}', "model"],
    [400, '{"error":{"message":"Your credit balance is too low to access the Anthropic API"}}', "credit"],
    [500, "", "down"],
    [null, "timeout", "down"],
  ] as const)("%s %s → %s", (status, body, want) => expect(ownError(status, body)).toBe(want));
});

describe("one's own AI: models", () => {
  it("every suggestion is a fixed name of a chat model", () => {
    for (const k of SUGGESTED_KEYS) {
      const p = k.split(":")[0] as OwnProvider;
      expect(modelName(p, SUGGESTED[k]), k).toBe(true);
      expect(isChatModel(p, SUGGESTED[k]), k).toBe(true);
    }
  });
  it("no automatic choosers, no other addresses, no other kinds of model", () => {
    for (const [p, m] of [["openrouter", "openrouter/auto"], ["openrouter", "gpt-6-luna"], ["openai", "chatgpt-4o-latest"], ["gemini", "../../x"], ["gemini", "gemini-flash-latest"], ["openai", "a b"], ["openai", "x?y=1"]] as const) expect(modelName(p, m), m).toBe(false);
    for (const [p, m] of [["openai", "text-embedding-3-small"], ["openai", "gpt-image-2"], ["groq", "whisper-large-v3"], ["gemini", "gemini-3-flash-tts"]] as const) expect(isChatModel(p, m), m).toBe(false);
  });
  it("a choice by kind follows the suggestion", () => {
    expect(suggestionFor("openrouter", null)).toBe("openrouter:free");
    expect(suggestionFor("openrouter", "@best")).toBe("openrouter:best");
    expect(suggestionFor("openai", null)).toBe("openai");
    expect(suggestionFor("openai", "gpt-6")).toBeNull();
  });
  it("thinking models are asked without a temperature", () => {
    expect(ownCaps("openai", "gpt-6-luna")).toMatchObject({ temperature: false, limit: "max_completion_tokens" });
    expect(ownCaps("groq", "openai/gpt-oss-120b").extra).toEqual({ reasoning_effort: "low" });
    expect(seesPictures("groq", "openai/gpt-oss-120b")).toBe(false);
  });
});

describe("one's own AI: keys", () => {
  it("is known by its shape, and nothing like one survives in a log", () => {
    const keys: Record<OwnProvider, string> = { openrouter: `sk-or-v1-${"a1".repeat(32)}`, gemini: `AIza${"b2".repeat(18)}`, openai: `sk-proj-${"c3".repeat(30)}`, anthropic: `sk-ant-api03-${"d4".repeat(40)}`, deepseek: `sk-${"e5".repeat(16)}`, groq: `gsk_${"f6".repeat(26)}` };
    for (const p of Object.keys(OWN) as OwnProvider[]) {
      expect(OWN[p].looks.test(keys[p]), p).toBe(true);
      expect(OWN[p].looks.test("my password"), p).toBe(false);
      expect(scrub(`bad key ${keys[p]} given`), p).not.toContain(keys[p].slice(8, 24));
    }
    expect(scrub("x odd.key.value y", "odd.key.value")).toBe("x ••• y");
  });
});

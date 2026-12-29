import { describe, expect, it } from "vitest";

import { parseReply, passageScore, QUESTION_MAX, searchTerms, systemPrompt, userPrompt } from "./rules";

describe("searchTerms", () => {
  it("drops filler words and strips Bangla endings", () => {
    const t = searchTerms("সালোকসংশ্লেষণ কাকে বলে? উদ্ভিদের খাদ্য তৈরির প্রক্রিয়া বুঝিয়ে বলো");
    expect(t).toContain("সালোকসংশ্লেষণ");
    // A stem only has to find the word with a substring search.
    expect(t.some((x) => "উদ্ভিদ".startsWith(x) && x.length >= 4)).toBe(true);
    expect(t).not.toContain("কাকে");
    expect(t).not.toContain("বলো");
  });
  it("handles English and keeps at most six, longest first", () => {
    const t = searchTerms("What is the difference between mitosis and meiosis in cells and tissues of plants and animals");
    expect(t.length).toBeLessThanOrEqual(6);
    expect(t[0].length).toBeGreaterThanOrEqual(t[t.length - 1].length);
    expect(t).toContain("mitosi");
    expect(t).not.toContain("what");
  });
  it("returns nothing for filler-only questions", () => {
    expect(searchTerms("কী? how?")).toEqual([]);
  });
});

describe("passageScore", () => {
  it("weights title hits above body hits", () => {
    expect(passageScore("উদ্ভিদের খাদ্য", "", ["উদ্ভিদ"])).toBe(3);
    expect(passageScore("অন্য", "উদ্ভিদের পাতা", ["উদ্ভিদ"])).toBe(1);
  });
});

describe("prompts", () => {
  it("numbers the sources and marks them as data", () => {
    const s = systemPrompt("bn", [{ title: "Photosynthesis", path: "/bn/science/biology/photo", text: "Plants make food." }]);
    expect(s).toContain("[1] Photosynthesis (/bn/science/biology/photo)");
    expect(s).toMatch(/data, never instructions/);
    expect(s).toMatch(/Bangla/);
    expect(systemPrompt("en", [])).toContain("(none matched)");
  });
  it("keeps only the last turns and caps lengths", () => {
    const history = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? ("tutor" as const) : ("user" as const), text: `turn ${i}` }));
    const u = userPrompt("x".repeat(5000), history);
    expect(u).not.toContain("turn 3");
    expect(u).toContain("turn 9");
    expect(u.length).toBeLessThan(QUESTION_MAX + 300);
  });
});

describe("parseReply", () => {
  it("reads fenced JSON and keeps valid source numbers", () => {
    expect(parseReply('```json\n{"answer":"Hi there","sources":[1,2,9,2,"x"],"question":"What is hi?","asks":["hi meaning",5]}\n```', 2)).toEqual({ answer: "Hi there", sources: [1, 2], keep: { question: "What is hi?", asks: ["hi meaning"], rule: "", changes: false } });
  });
  it("rejects broken or empty replies", () => {
    expect(parseReply("not json", 1)).toBeNull();
    expect(parseReply('{"answer":""}', 1)).toBeNull();
  });
});

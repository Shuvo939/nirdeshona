import { describe, expect, it } from "vitest";

import { cleanOption, itemProblem, parseItems, readerPrompt } from "./extract";

describe("past-paper extraction", () => {
  it("parses the reader's reply and keeps bad numbers safe", () => {
    const items = parseItems({ questions: [{ number: 3, page: "2", kind: "mcq", stem: "প্রশ্ন", options: ["ক", "খ"], correct: "1", keyOnPaper: true }, { kind: "other", stem: "লেখো" }, 5] });
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ number: "3", page: 2, correct: 1, keyOnPaper: true, unclear: false });
    expect(items[1]).toMatchObject({ kind: "other", page: 1, correct: -1 });
  });
  it("strips printed option letters", () => {
    expect(cleanOption("ক. ঢাকা")).toBe("ঢাকা");
    expect(cleanOption("(খ) চট্টগ্রাম")).toBe("চট্টগ্রাম");
    expect(cleanOption("A) Dhaka")).toBe("Dhaka");
    expect(cleanOption("2. 15 m")).toBe("15 m");
    expect(cleanOption("কক্সবাজার")).toBe("কক্সবাজার");
    expect(cleanOption("1971")).toBe("1971");
  });
  it("keeps printed traps but drops broken items", () => {
    const ok = { number: "1", page: 1, kind: "mcq" as const, stem: "কোনটি সঠিক?", options: ["i", "ii", "i ও ii", "উপরের সবগুলো"], correct: -1, keyOnPaper: false, unclear: false };
    expect(itemProblem(ok)).toBeNull();
    expect(itemProblem({ ...ok, options: ["a"] })).toBe("options_count");
    expect(itemProblem({ ...ok, options: ["a", "a "] })).toBe("options_repeat");
    expect(itemProblem({ ...ok, stem: "" })).toBe("no_question_text");
  });
  it("tells the reader what the paper is", () => {
    const p = readerPrompt({ exam: "SSC", authority: "dhaka", year: 2023, paperRef: null, subject: "পদার্থবিজ্ঞান", language: "bn" });
    expect(p.user).toContain("SSC (dhaka), 2023");
    expect(p.system).toContain("exactly as printed");
  });
});

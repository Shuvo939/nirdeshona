import { describe, expect, it } from "vitest";

import { currentOk, PASSAGES, score, wordStates } from "./typing";

const P = "আমি ভাত খাই রোজ";

describe("typing practice", () => {
  it("marks words done, wrong, current and todo", () => {
    expect(wordStates(P, "")).toEqual(["current", "todo", "todo", "todo"]);
    expect(wordStates(P, "আমি ভা")).toEqual(["done", "current", "todo", "todo"]);
    expect(wordStates(P, "আমি ভাট ")).toEqual(["done", "wrong", "current", "todo"]);
  });

  it("flags a typo inside the word being typed", () => {
    expect(currentOk(P, "আমি ভা")).toBe(true);
    expect(currentOk(P, "আমি ভি")).toBe(false);
    expect(currentOk(P, "আমি ")).toBe(true);
  });

  it("scores words per minute and accuracy", () => {
    const s = score(P, "আমি ভাট খাই ", 30_000);
    expect(s.correct).toBe(2);
    expect(s.wrong).toBe(1);
    expect(s.wpm).toBe(4);
    expect(s.accuracy).toBeLessThan(100);
    expect(s.finished).toBe(false);
  });

  it("an unfinished last word doesn't count as wrong; the full passage finishes", () => {
    expect(score(P, "আমি ভা", 10_000).wrong).toBe(0);
    const done = score(P, "আমি ভাত খাই রোজ", 20_000);
    expect(done).toMatchObject({ correct: 4, wrong: 0, accuracy: 100, finished: true, wpm: 12 });
  });

  it("matches text typed in a different Unicode form", () => {
    const decomposed = "নয়".normalize("NFD");
    expect(score("নয়", decomposed, 5000).correct).toBe(1);
  });

  it("has passages in both languages", () => {
    expect(PASSAGES.bn.length).toBeGreaterThan(2);
    expect(PASSAGES.en.length).toBeGreaterThan(2);
  });
});

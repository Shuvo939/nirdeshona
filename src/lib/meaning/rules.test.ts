import { describe, expect, it } from "vitest";

import { isShort, likeness, meaningText, nearEnough, queryKey, questionText, sameAnswer, vectorText } from "./rules";

const row = (id: string, near: number, short = false) => ({ id, near, short });
const ids = (l: { id: string }[]) => l.map((x) => x.id);

describe("what is near enough", () => {
  it("nothing at all when the nearest is far", () => {
    expect(nearEnough([row("a", 0.56), row("b", 0.5)], 5)).toEqual([]);
    expect(nearEnough([], 5)).toEqual([]);
  });
  it("drops what is far behind the nearest, and keeps to the limit", () => {
    expect(ids(nearEnough([row("c", 0.6), row("a", 0.72), row("b", 0.68)], 5))).toEqual(["a", "b"]);
    expect(ids(nearEnough([row("a", 0.7), row("b", 0.69), row("c", 0.68)], 2))).toEqual(["a", "b"]);
  });
  it("a title of a word or two has to be nearer", () => {
    expect(nearEnough([row("চাকরি", 0.6, true)], 5)).toEqual([]);
    expect(ids(nearEnough([row("চাকরি", 0.66, true), row("a", 0.64)], 5))).toEqual(["a", "চাকরি"]);
    expect(isShort("চাকরি")).toBe(true);
  });
  it("one spelling of a question, and pgvector's way of writing", () => {
    expect(queryKey("  Write   a CV ")).toBe("write a cv");
    expect(vectorText([0.12345678, -1])).toBe("[0.123457,-1]");
    expect(meaningText({ title: "t", sub: null, body: "b".repeat(5000) })).toHaveLength(1500);
  });
});

describe("questions that ask the same", () => {
  it("compares words and options, without pictures and signs", () => {
    expect(questionText("**HTML** কী?\n\n![বর্তনী](/a.svg)", ["ভাষা", " "])).toBe("HTML কী? বর্তনী\nভাষা");
  });
  it("needs the same right answer, whatever the signs and digits", () => {
    expect(sameAnswer(["টিম বার্নার্স-লি"], ["টিম বার্নার্স লি"])).toBe(true);
    expect(sameAnswer(["৪"], ["4"])).toBe(true);
    expect(sameAnswer(["IEEE 802.11"], ["IEEE 802.16"])).toBe(false);
    // In a formula the signs are the answer.
    expect(sameAnswer(["$A+B$"], ["$A \\cdot B$"])).toBe(false);
    expect(sameAnswer(["$A + B$"], ["$A+B$"])).toBe(true);
    expect(sameAnswer([], [])).toBe(false);
  });
  it("takes “i ও ii” for no answer at all", () => {
    expect(sameAnswer(["i ও ii"], ["i ও ii"])).toBe(false);
    expect(sameAnswer(["i, ii ও iii"], ["i, ii ও iii"])).toBe(false);
  });
});

it("likeness starts above what any two posts have in common", () => {
  expect(likeness(0.5)).toBe(0);
  expect(likeness(0.65)).toBe(0.5);
  expect(likeness(0.9)).toBe(1);
});

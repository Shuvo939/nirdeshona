import { describe, expect, it } from "vitest";

import { isShort, meaningText, nearEnough, queryKey, vectorText } from "./rules";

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

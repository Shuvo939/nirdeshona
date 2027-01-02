import { describe, expect, it } from "vitest";

import { hardest, troubles, type KeyStats } from "./teach-rules";

const row = (key: string, o: Partial<KeyStats>): KeyStats => ({ key, readers: 0, done: 0, left: 0, accuracy: null, tried: 0, ...o });

describe("the teacher's page", () => {
  it("names where many stop or go wrong, the one that concerns most people first", () => {
    const t = troubles([row("a", { readers: 10, left: 6 }), row("b", { readers: 40, done: 38, left: 2, tried: 40, accuracy: 50 }), row("c", { readers: 10, done: 9, tried: 9, accuracy: 90 })]);
    expect(t.map((x) => [x.key, x.why])).toEqual([["b", ["wrong"]], ["a", ["stop"]]]);
  });
  it("says nothing from a handful of people", () => {
    expect(troubles([row("a", { readers: 4, left: 4, tried: 4, accuracy: 0 })])).toEqual([]);
  });
  it("counts each question, and shows a wrong answer only when two gave it", () => {
    const h = hardest([
      [{ said: "goed", right: false }, { said: "the", right: true }],
      [{ said: " Goed", right: false }, { said: "my secret", right: false }],
      [{ said: null, right: false }, { said: "the", right: true }],
    ]);
    expect(h[0]).toEqual({ at: 0, asked: 3, wrong: 3, empty: 1, rate: 100, common: [{ said: "goed", n: 2 }] });
    expect(h[1]).toMatchObject({ wrong: 1, rate: 33, common: [] });
  });
});

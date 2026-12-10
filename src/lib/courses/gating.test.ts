import { describe, expect, it } from "vitest";

import { lockedLessons, nextToDo } from "./gating";

const L = (id: string, preview = false) => ({ id, preview });
const order = [L("a"), L("b"), L("c", true), L("d"), L("e")];

describe("lesson gating", () => {
  it("only the first lesson is open at the start (plus previews)", () => {
    expect([...lockedLessons(order, new Set())]).toEqual(["b", "d", "e"]);
    expect(nextToDo(order, new Set())).toBe("a");
  });

  it("finishing lessons in order opens the next one", () => {
    expect([...lockedLessons(order, new Set(["a"]))]).toEqual(["d", "e"]);
    expect([...lockedLessons(order, new Set(["a", "b", "c"]))]).toEqual(["e"]);
    expect(nextToDo(order, new Set(["a", "b"]))).toBe("c");
  });

  it("an unfinished preview still blocks what comes after it", () => {
    expect(lockedLessons(order, new Set(["a", "b"])).has("d")).toBe(true);
  });

  it("finished lessons stay open even after an earlier one is undone", () => {
    expect(lockedLessons(order, new Set(["b", "d"])).has("d")).toBe(false);
    expect(lockedLessons(order, new Set(["b", "d"])).has("e")).toBe(true);
  });

  it("all done: nothing locked, nothing next", () => {
    const all = new Set(order.map((l) => l.id));
    expect(lockedLessons(order, all).size).toBe(0);
    expect(nextToDo(order, all)).toBeNull();
  });
});

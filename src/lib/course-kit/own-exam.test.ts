import { describe, expect, it } from "vitest";

import { chooseSets, minutesFor, packOwn, poolOf, quickPick, sizeOf, standing, unpackOwn, weakest, wrongAgain, type Own } from "./own-exam";
import type { SetRow } from "./sets";

const rows = (id: string, n: number, kept = 2): SetRow[] => Array.from({ length: n }, (_, i) => ({ slug: `${id}-${i + 1}`, key: `set1/${id}-${i + 1}`, title: "", level: ((i % 3) + 1) as 1 | 2 | 3, n: i + 1, ...(i >= n - kept ? { use: "check" as const } : {}) }));
const items = [{ id: "verbs", rows: rows("verbs", 8), worth: 5 }, { id: "letter", rows: rows("letter", 5), worth: 8 }];
const own = (o: Partial<Own> = {}): Own => ({ pick: { verbs: 2, letter: 1 }, source: "all", level: 0, minutes: null, show: "end", ...o });
const tried = { "set1/verbs-1": { last: 4, total: 10 }, "set1/verbs-2": { last: 10, total: 10 }, "set1/letter-1": { last: 9, total: 10 } };

describe("an exam of one's own", () => {
  it("never takes a set kept for a check or model, nor one that is shut", () => {
    expect(poolOf(items[0], own(), {}).map((r) => r.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(poolOf(items[0], own(), {}, 2).map((r) => r.n)).toEqual([1, 2]);
    for (let i = 0; i < 50; i++) for (const s of chooseSets(items, own({ pick: { verbs: 10, letter: 10 } }), {}, 3)) expect(Number(s.split("-")[1])).toBeLessThanOrEqual(3);
  });
  it("takes from new ones, or from those with mistakes, by level", () => {
    expect(poolOf(items[0], own({ source: "new" }), tried).map((r) => r.n)).toEqual([3, 4, 5, 6]);
    expect(poolOf(items[0], own({ source: "wrong" }), tried).map((r) => r.n)).toEqual([1]);
    expect(poolOf(items[0], own({ level: 2 }), tried).map((r) => r.n)).toEqual([2, 5]);
  });
  it("prefers what was not seen, in the paper's order", () => {
    const got = chooseSets(items, own({ pick: { letter: 1, verbs: 4 } }), tried);
    expect(got.slice(0, 4).sort()).toEqual(["verbs-3", "verbs-4", "verbs-5", "verbs-6"]);
    expect(got).toHaveLength(5);
  });
  it("counts what there is, not what was wished for", () => {
    expect(sizeOf(items, own({ pick: { verbs: 9, letter: 1 } }), {})).toEqual({ sets: 7, marks: 38, short: 3, minutes: 38 * 1.8 });
    expect(minutesFor(100)).toBe(180);
  });
  it("goes into a link and back; a broken link is nothing", () => {
    const o = own({ minutes: 45, level: 2, source: "new", show: "each" });
    expect(unpackOwn(packOwn(o))).toEqual(o);
    for (const bad of [null, "", "x", "verbs.2", "~all~0~0~end", "verbs.2~secret~0~0~end", "verbs.2~all~9~0~end", "../x~all~0~0~end"]) expect(unpackOwn(bad)).toBeNull();
    expect(unpackOwn("verbs.99~all~0~999~end")).toMatchObject({ pick: { verbs: 10 }, minutes: 600 });
  });
  it("knows where one stands, and what fits in half an hour", () => {
    expect(standing(items[0], {})).toBeNull();
    expect(standing(items[0], tried)).toEqual({ done: 2, part: 0.7 });
    expect(weakest(items, tried).map((w) => w.item.id)).toEqual(["verbs"]);
    expect(wrongAgain(items, tried)).toMatchObject({ sets: expect.any(Number), own: { source: "wrong", minutes: null, show: "each", pick: { verbs: expect.any(Number) } } });
    expect(wrongAgain(items, {})).toMatchObject({ sets: 0, own: { pick: {} } });
    expect(quickPick(items, tried, 30)).toEqual({ verbs: 1, letter: 1 });
    expect(quickPick(items, tried, 12)).toEqual({ verbs: 1 });
  });
});

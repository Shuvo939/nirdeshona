import { describe, expect, it } from "vitest";

import { inOrder, partOfUnit, unitNo } from "@/lib/course-kit/numbers";
import { KITS } from "@/lib/course-kit/kit";
import { leansOn, letterAt, markOrder, openOrder, printed } from "@/lib/course-kit/order-set";

import { ROW_MARKS, UNITS } from "./content";
import { MARKS } from "./kit";
import { ORDER_RULES } from "./order-rules";
import { ORDER_TEXTS } from "./order-texts";
import { ENG1_ITEMS } from "./source";

const sets = ENG1_ITEMS[0].sets;

describe("rearranging sets", () => {
  it.each(sets.map((s) => [s.id, s] as const))("%s: ten sentences, each with a clue that is in it and leans on an earlier one", (_, s) => {
    expect(s.lines).toHaveLength(10);
    expect(s.lines[0].rule).toBe("first");
    expect(s.lines[9].rule).toBe("last");
    s.lines.forEach((l, i) => {
      expect(l.t, l.clue).toContain(l.clue);
      expect(ORDER_RULES).toHaveProperty(l.rule);
      if (i === 0) expect(l.from).toBeUndefined();
      if (l.from) expect(leansOn(s.lines, i), `${s.id}/${i + 1}: ${l.from}`).toBeGreaterThanOrEqual(0);

    });
    // A few sentences are tied by what happens, not by a word.
    expect(s.lines.slice(1).filter((l) => !l.from).length).toBeLessThanOrEqual(2);
    expect(new Set(s.lines.map((l) => l.t)).size).toBe(10);
  });
  it("20 sets, stories and topics alike, no two with the same sentence", () => {
    expect(sets).toHaveLength(20);
    expect(sets.filter((s) => s.kind === "topic")).toHaveLength(10);
    expect(new Set(sets.flatMap((s) => s.lines.map((l) => l.t))).size).toBe(200);
  });
  it("the printed order gives nothing away and is always the same", () => {
    for (const s of sets) {
      const p = printed(s);
      expect(printed(s)).toEqual(p);
      expect([...p].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      p.forEach((x, i) => expect(x === i || p[i + 1] === x + 1, s.id).toBe(false));
      expect(JSON.stringify(openOrder(s, 1))).not.toMatch(/"(why|clue|rule|from)":/);
    }
  });
  it("marks each place, and counts neighbours", () => {
    const s = sets[0];
    const right = s.lines.map((_, i) => letterAt(printed(s).indexOf(i)));
    expect(markOrder(s, 1, right)).toMatchObject({ right: 10, score: 10, marks: 10, pairs: 9 });
    // The first sentence put last: every place is wrong, eight neighbours are right.
    expect(markOrder(s, 1, [...right.slice(1), right[0]])).toMatchObject({ right: 0, score: 0, pairs: 8 });
    expect(markOrder(s, 1, [])).toMatchObject({ right: 0, pairs: 0 });
    expect(markOrder(s, 1, right.map((x) => ` ${x.toUpperCase()} `)).right).toBe(10);
  });
});

describe("the lab's texts", () => {
  it.each(ORDER_TEXTS.map((t) => [t.name, t] as const))("%s", (_, t) => {
    expect([...t.print].sort()).toEqual(t.lines.map((__, i) => i));
    t.lines.forEach((l, i) => {
      expect(l.t).toContain(l.clue);
      if (i) expect(leansOn(t.lines, i), l.t).toBeGreaterThanOrEqual(0);
    });
    const practice = sets.flatMap((s) => s.lines.map((l) => l.t));
    expect(t.lines.filter((l) => practice.includes(l.t))).toEqual([]);
  });
});

describe("units", () => {
  it("carry the paper's 100 marks: 60 for reading, 40 for writing", () => {
    expect(ROW_MARKS.slice(0, 13)).toEqual([...MARKS]);
    expect(ROW_MARKS.slice(13).every((m) => m === 0)).toBe(true);
    expect(MARKS.slice(1, 7).reduce<number>((a, b) => a + b, 0)).toBe(60);
    expect(MARKS.reduce<number>((a, b) => a + b, 0)).toBe(100);
  });
  it("are counted from 1 in each part, in the order of the learner's book", () => {
    const k = KITS.eng1;
    expect(partOfUnit(k, 22)?.id).toBe("book");
    expect(partOfUnit(k, 6)?.id).toBe("exam");
    // The module of question 6 is number 6.
    expect(Array.from({ length: 11 }, (_, i) => unitNo(k, i + 1))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect([unitNo(k, 22, "2027"), unitNo(k, 22, "2028")]).toEqual([10, 10]);
    expect([unitNo(k, 13, "2027"), unitNo(k, 13, "2028")]).toEqual([1, 2]);
    expect([unitNo(k, 23, "2027"), unitNo(k, 23, "2028")]).toEqual([11, 12]);
    expect(inOrder(k, UNITS, "2028")[0].units.map((u) => u.slug).slice(0, 3)).toEqual(["myths-and-literature", "education-and-life", "art-and-craft"]);
  });
  it("a lesson on the book says whose text it is and has words, a passage of ours and questions with answers", () => {
    for (const l of UNITS[22].lessons) {
      const kinds = l.blocks.map((b) => b.t);
      const words = l.blocks.flatMap((b) => (b.t === "words" ? b.items : []));
      expect(words.length, l.slug).toBeGreaterThanOrEqual(12);
      expect(words.length).toBeLessThanOrEqual(15);
      // The sentence of a word really uses it.
      for (const w of words) expect(w.eg.toLowerCase(), w.w).toContain(w.w.toLowerCase().slice(0, Math.max(3, w.w.length - 2)));
      expect(kinds).toContain("passage");
      expect(l.blocks.filter((b) => b.t === "q").length, l.slug).toBeGreaterThanOrEqual(5);
      expect(l.blocks.flatMap((b) => (b.t === "written" ? b.items : [])).length, l.slug).toBe(7);
      expect(JSON.stringify(l.blocks[0])).toContain("NCTB");
    }
  });
  it("the right answer is not always at the same place", () => {
    for (const u of UNITS.filter((x) => x.lessons.length)) {
      const at = [0, 0, 0, 0];
      for (const l of u.lessons) for (const q of [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))]) if ("options" in q && typeof q.a === "number") at[q.a]++;
      const all = at.reduce((a, b) => a + b);
      expect(Math.max(...at) / all, `${u.slug}: ${at}`).toBeLessThan(0.6);
    }
  });
});

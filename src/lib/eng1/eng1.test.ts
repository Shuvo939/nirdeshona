import { describe, expect, it } from "vitest";

import { inOrder, partOfUnit, unitNo } from "@/lib/course-kit/numbers";
import { FIGURE_IDS } from "@/components/ict/figures/ids";
import { KITS } from "@/lib/course-kit/kit";
import { leansOn, letterAt, markOrder, openOrder, printed } from "@/lib/course-kit/order-set";

import { facts, faults, numbersIn, top, type Chart } from "./chart";
import { ROW_MARKS, UNITS } from "./content";
import { MARKS } from "./kit";
import { ORDER_RULES } from "./order-rules";
import { ORDER_TEXTS } from "./order-texts";
import { ORDER_MODELS } from "./content/sets/order-models";
import { ORDER_STORIES } from "./content/order-stories";
import { ORDER_TOPICS } from "./content/order-topics";

const own = [...ORDER_STORIES, ...ORDER_TOPICS];
const sets = [...own, ...ORDER_MODELS];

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
  it("20 sets and 8 for the models, stories and topics alike, no two with the same sentence", () => {
    expect([own.length, ORDER_MODELS.length]).toEqual([20, 8]);
    expect(own.filter((s) => s.kind === "topic")).toHaveLength(10);
    expect(new Set(sets.flatMap((s) => s.lines.map((l) => l.t))).size).toBe(280);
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
    for (const u of UNITS.slice(13).filter((x) => x.lessons.length)) {
      const asked = u.lessons.flatMap((l) => [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))]);
      const key = asked.map((q) => JSON.stringify([q.q, "options" in q ? q.options : "items" in q ? q.items : "pairs" in q ? q.pairs : ""]));
      expect(key.filter((q, i) => key.indexOf(q) !== i), u.slug).toEqual([]);
      // Choosing from four, or true and false, is at most three questions in ten: the board asks the rest in words.
      const easy = asked.filter((q) => "options" in q && !Array.isArray(q.a)).length + asked.filter((q) => "tf" in q || q.kind === "tf").length;
      expect(easy / asked.length, `${u.slug}: ${easy} of ${asked.length}`).toBeLessThanOrEqual(0.3);
      expect(u.labs, u.slug).toContain("bookwords");
    }
    for (const l of UNITS.slice(13).flatMap((u) => u.lessons)) {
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
  it("an exam lesson has twelve questions, two drawings, a summary and a memory aid; nothing is asked twice", () => {
    const addresses = new Set(UNITS.flatMap((u) => u.lessons.map((l) => `u${u.n}/${l.slug}`)));
    for (const u of UNITS.slice(0, 13).filter((x) => x.lessons.length)) {
      const asked = u.lessons.flatMap((l) => [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))].map((q) => JSON.stringify([q.q, "options" in q ? q.options : "items" in q ? q.items : "pairs" in q ? q.pairs : ""])));
      expect(asked.filter((q, i) => asked.indexOf(q) !== i), u.slug).toEqual([]);
      for (const l of u.lessons) {
        const n = (t: string) => l.blocks.filter((b) => b.t === t).length;
        expect(l.checks.length, l.slug).toBeGreaterThanOrEqual(12);
        expect(n("figure"), l.slug).toBeGreaterThanOrEqual(2);
        expect(n("q"), l.slug).toBeGreaterThanOrEqual(2);
        for (const t of ["keys", "memory", "exam", "tricks", "example"]) expect(n(t), `${l.slug} ${t}`).toBe(1);
        for (const b of l.blocks) {
          if (b.t === "table") expect(b.why, `${l.slug} ${b.caption}`).toHaveLength(b.rows.length - 1);
          if (b.t === "figure") expect(FIGURE_IDS as readonly string[]).toContain(b.fig);
        }
        for (const p of l.prereq ?? []) expect(addresses, `${l.slug}: ${p}`).toContain(p);
        for (const q of [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))]) {
          if ("options" in q) expect(new Set(q.options).size, q.q).toBe(q.options.length);
          if (q.kind === "fill") expect(q.q.split("___"), q.q).toHaveLength(2);
        }
        // Lines set without Markdown carry no single star.
        const plain = [...(l.mistakes ?? []), ...l.checks.flatMap((q) => [q.q, q.why]), ...l.blocks.flatMap((b) => (b.t === "exam" || b.t === "tricks" || b.t === "keys" ? b.items : b.t === "table" ? [...b.rows.flat(), ...(b.why ?? [])] : b.t === "example" ? [b.given, ...b.steps, b.answer] : []))];
        for (const x of plain) expect(x.replaceAll("**", ""), l.slug).not.toContain("*");
      }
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

describe("charts", () => {
  const all = UNITS.flatMap((u) => u.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.t === "figure" && b.fig === "data-chart" ? [[l.slug, b.props as unknown as Chart] as const] : []))));
  it("every chart is whole: a value for each name, a pie that adds up", () => {
    expect(all.length).toBeGreaterThanOrEqual(5);
    for (const [slug, c] of all) {
      expect(faults(c), `${slug} ${c.title}`).toEqual([]);
      const most = Math.max(...c.series.flatMap((s) => s.values));
      expect(top(c)).toBeGreaterThan(most);
      expect(top(c)).toBeLessThan(most * 2.2);
      expect(top(c) % 4).toBe(0);
    }
  });
  it("finds what a description cannot leave out", () => {
    const c: Chart = { kind: "line", title: "t", unit: "%", x: ["a", "b", "c"], series: [{ name: "n", values: [3, 9, 9] }] };
    expect(facts(c)).toEqual({ most: "b", mostValue: 9, least: "a", leastValue: 3, first: 3, last: 9, way: "up" });
    expect(facts({ ...c, series: [{ name: "n", values: [3, 9, 4] }] }).way).toBe("mixed");
    expect(faults({ ...c, kind: "pie" })).toEqual(["not a whole pie"]);
    expect(numbersIn("38 per cent, 1,200 people and 20.5%")).toEqual([38, 1200, 20.5]);
  });
});

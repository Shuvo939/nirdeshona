import { describe, expect, it } from "vitest";

import { PAPERS, paperName, PREP_ANSWERS, PREP_LIST, PREP_ROWS, WORD_LIST, WORD_ROWS, yearOf } from "./board-words";
import { judgeWord, wordOf } from "./vocab";
import { MODEL_WORDS, askedInModels } from "./model-words";
import { askPairs, askPaper, askPreps, askSheet, blanked, cardsFrom, hardFrom, inSource, judgePrep, levelOf, prepKey, runsFrom, SOURCES, timesAsked, weight } from "./word-practice";

describe("what the boards asked", () => {
  it("every paper is whole and named, and asked once", () => {
    for (const rows of [PREP_ROWS, WORD_ROWS]) {
      const ids = rows.flatMap((r) => r.ids);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        expect([2017, 2018, 2019, 2022, 2023, 2024], id).toContain(yearOf(id));
        expect(paperName(id), id).toMatch(/^[ঀ-৿() ]+ ২০[০-৯]{2}$/);
      }
    }
    for (const r of PREP_ROWS) expect(r.gaps, r.ids[0]).toHaveLength(10);
    for (const r of WORD_ROWS) expect([10, 14], r.ids[0]).toContain(r.words.length);
    expect(PAPERS).toEqual({ prep: 45, words: 36 });
    expect(PREP_ANSWERS.reduce((s, x) => s + x[1], 0)).toBe(450);
    expect(PREP_ANSWERS[0][0]).toBe("of");
  });
  it("whatever a board asked stands in our list with an answer, so every count comes from a paper", () => {
    for (const r of PREP_ROWS) for (const g of r.gaps.filter((x) => x.w)) for (const id of r.ids) expect(PREP_LIST.some((x) => x.w === g.w && x.papers.includes(id)), `${id} ${g.w} ${g.p}`).toBe(true);
    for (const r of WORD_ROWS) for (const x of r.words) for (const id of r.ids) {
      expect(wordOf(x.w)?.[x.side].length, `${id} ${x.w}`).toBeGreaterThan(0);
      expect(WORD_LIST.find((y) => y.w === x.w)?.papers.some((p) => p.id === id && p.side === x.side)).toBe(true);
    }
    expect(PREP_LIST.find((x) => x.w === "devoid")?.papers).toEqual(["CtgB24", "RB24", "CtgB23", "SB23"]);
  });
  it("no pair twice; a set phrase holds its preposition; each sentence has one gap", () => {
    expect(new Set(PREP_LIST.map(prepKey)).size).toBe(PREP_LIST.length);
    for (const x of PREP_LIST) {
      if (x.k === "s") expect(` ${x.w} `, x.w).toContain(` ${x.p} `);
      expect(blanked(x).match(/____/g), `${x.w} ${x.p}`).toHaveLength(1);
    }
  });
  it("ten questions, each with a right answer that counts as right", () => {
    const some = () => 0.4;
    for (const a of askPreps(PREP_LIST, some, 999)) expect(judgePrep(a.right, ` ${a.right[0].toUpperCase()} `)).toBe("ok");
    expect(judgePrep(["to"], "for")).toBe("no");
    expect(askPreps(PREP_LIST, some)).toHaveLength(10);
    expect(hardFrom("nonsense")).toEqual([]);
    expect(hardFrom('["p:a:b",3]')).toEqual(["p:a:b"]);
  });
});

describe("the synonym and antonym studio", () => {
  const some = () => 0.4;
  const none = new Set<string>();
  it("what the model and college papers asked stands in our list, with an answer for the side asked", () => {
    expect(new Set(MODEL_WORDS).size).toBe(MODEL_WORDS.length);
    expect(MODEL_WORDS.length).toBeGreaterThan(700);
    for (const w of MODEL_WORDS) {
      const n = askedInModels(w);
      expect(n.same + n.opposite, w).toBeGreaterThan(0);
      if (n.same) expect.soft(wordOf(w)?.same.length, `${w} synonym`).toBeGreaterThan(0);
      if (n.opposite) expect.soft(wordOf(w)?.opposite.length, `${w} antonym`).toBeGreaterThan(0);
    }
  });
  it("a board's question is asked as it was: its words, its order, its number", () => {
    for (const r of WORD_ROWS) expect(askPaper(r)).toEqual(r.words);
    expect(askPaper(WORD_ROWS.find((r) => r.ids.includes("DB24"))!)).toHaveLength(14);
  });
  it("a learner's own sheet: as many as wanted, the side wanted, and every answer we show counts as right", () => {
    for (const side of ["same", "opposite", "both"] as const) {
      const asks = askSheet(WORD_LIST, side, 999, some);
      for (const a of asks) {
        if (side !== "both") expect(a.side).toBe(side);
        const right = wordOf(a.w)![a.side];
        expect(right.length, `${a.w} ${a.side}`).toBeGreaterThan(0);
        for (const r of right) expect(judgeWord(`${a.w}:${a.side}`, r), `${a.w} ${r}`).toBe("ok");
      }
      expect(askSheet(WORD_LIST, side, 14, some)).toHaveLength(14);
    }
  });
  it("pairs to join: no answer fits two of the words", () => {
    let n = 0;
    for (const side of ["same", "opposite"] as const)
      for (let i = 0; i < 40; i++) {
        const pairs = askPairs(WORD_LIST.slice(i * 20), side, Math.random);
        expect(pairs).toHaveLength(6);
        for (const a of pairs) for (const b of pairs) expect(judgeWord(`${a.w}:${side}`, b.to) === "ok", `${a.w} ${b.to}`).toBe(a === b);
        n++;
      }
    expect(n).toBe(80);
  });
  it("where words come from, and what is asked most", () => {
    for (const s of SOURCES) for (const x of WORD_LIST.filter((y) => inSource(y, s, none, {}))) if (s === "board") expect(x.papers.length).toBeGreaterThan(0);
    const x = WORD_LIST.find((y) => y.papers.length && timesAsked(y).models)!;
    expect(weight(x)).toBe(timesAsked(x).all + x.papers.length);
    expect(inSource(x, "hard", new Set([`w:${x.w}`]), {})).toBe(true);
    expect(inSource(x, "new", none, { [x.w]: { box: 1, due: 1 } })).toBe(false);
    expect([undefined, { box: 0, due: 0 }, { box: 3, due: 0 }].map(levelOf)).toEqual(["new", "learning", "known"]);
  });
  it("what the browser kept is read whatever it has become", () => {
    expect(cardsFrom('{"brave":{"box":1,"due":2},"nosuchword":{"box":1,"due":2},"calm":3}')).toEqual({ brave: { box: 1, due: 2 } });
    for (const bad of [null, "nonsense", "null", "[]"]) expect([cardsFrom(bad), runsFrom(bad)]).toEqual([{}, []]);
    expect(runsFrom('[{"at":1,"right":2,"of":10},{"at":1}]')).toEqual([{ at: 1, right: 2, of: 10 }]);
  });
});

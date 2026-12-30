import { describe, expect, it } from "vitest";

import { PAPERS, paperName, PREP_ANSWERS, PREP_LIST, PREP_ROWS, WORD_LIST, WORD_ROWS, yearOf } from "./board-words";
import { judgeWord, wordOf } from "./vocab";
import { askWords, blanked, hardFrom, judgePrep, prepKey } from "./word-practice";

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
    for (const a of askWords("prep", PREP_LIST, some, 999)) expect(judgePrep(a.right, ` ${a.right[0].toUpperCase()} `)).toBe("ok");
    expect(judgePrep(["to"], "for")).toBe("no");
    const words = askWords("word", WORD_LIST, some, 999);
    for (const a of words) if (a.kind === "word") for (const r of a.right) expect(judgeWord(a.ask, r), `${a.ask} ${r}`).toBe("ok");
    expect(askWords("word", WORD_LIST, some)).toHaveLength(10);
    expect(hardFrom("nonsense")).toEqual([]);
    expect(hardFrom('["p:a:b",3]')).toEqual(["p:a:b"]);
  });
});

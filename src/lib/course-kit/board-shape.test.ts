import { describe, expect, it, vi } from "vitest";

import { markOf } from "@/lib/eng2/marking";
import { allSets, SET_ITEMS, WRITE_ITEMS } from "@/lib/eng2/source";
import { parseSet } from "@/lib/eng2/set-text";
import { allSets as eng1Sets, ENG1_ITEMS } from "@/lib/eng1/source";

import { kitContent } from "./all";
import { writtenUnits } from "./content";
import { KIT_LIST } from "./kit";
import { worthOf } from "./papers";
import { checkRounds, checkRows, findSet, practiceRows } from "./sets";

vi.mock("server-only", () => ({}));

/*
 * A question is asked as the board asks it (docs/EXAMS.md, the rule for everything): how many answers it has and what each is worth.
 * The same in the papers of 2016 to 2019 and of 2026 (docs/ENGLISH2.md, "Marks of the board paper"); those of 2022 to 2024 were cut short and don't count.
 * A set that asks for more or less, or an item this list doesn't know, is red.
 */
const BOARD: Record<string, Record<string, [answers: number, each: number]>> = {
  eng2: {
    foundation: [10, 0.5], // ours: the board has no question for it, so it has the commonest shape
    articles: [10, 0.5], prepositions: [10, 0.5], phrases: [10, 0.5], complete: [10, 0.5], verbs: [10, 0.5], change: [5, 1], narration: [5, 1], pronouns: [5, 1], modifiers: [10, 0.5], connectors: [10, 0.5], synonyms: [10, 0.5],
    punctuation: [1, 5] /* one text with ten errors of half a mark */, letter: [1, 8], report: [1, 8], paragraph: [1, 10], composition: [1, 14],
  },
  eng1: {
    passage: [1, 15] /* A: five to pick, one mark each; B: five answers of two */, transfer: [1, 10] /* five boxes of two, or ten cells of one */, summary: [1, 10], clues: [10, 0.5], cloze: [10, 1], rearrange: [10, 1],
    paragraph: [1, 10], story: [1, 7], letter: [1, 5], graph: [1, 10], theme: [1, 8],
  },
};

describe("questions have the board's shape", () => {
  it("English 2nd: every set of every grammar question", () => {
    for (const { sets: _, ...item } of SET_ITEMS) {
      const sets = allSets(SET_ITEMS.find((x) => x.id === item.id)!);
      const [answers, each] = BOARD.eng2[item.id];
      expect(item.each, item.id).toBe(each);
      if (item.marks) continue;
      // Where the paper has a few more mistakes than it counts (pronoun reference: five to seven, five count), so do the sets, never more than that.
      if (item.need) expect(item.need, item.id).toBe(answers);
      for (const s of sets) {
        const n = parseSet(s.text).gaps.length;
        if (item.need) expect(n >= answers && n <= answers + 2, `${item.id}-${s.id}: ${n}`).toBe(true);
        else expect(n, `${item.id}-${s.id}`).toBe(answers);
      }
    }
  });
  it("punctuation: ten errors in every text", () => {
    const item = SET_ITEMS.find((x) => x.id === "punctuation")!;
    for (const s of allSets(item)) expect(markOf(item, s, []).total, s.id).toBe(10);
  });
  it("changing sentences: the board's mixture (two kinds of simple, compound and complex, one voice, one degree)", () => {
    for (const s of allSets(SET_ITEMS.find((x) => x.id === "change")!)) {
      const asked = parseSet(s.text).gaps.map((g) => g.cue.split(" → ")[1]);
      const n = (...k: string[]) => asked.filter((a) => k.includes(a)).length;
      expect([["Simple", "Compound", "Complex"].filter((k) => n(k)).length >= 2, n("Active", "Passive"), n("Positive", "Comparative", "Superlative") >= 1], `${s.id} ${asked}`).toEqual([true, 1, true]);
    }
  });
  it("English 1st: every set of questions 1 to 11, each worth what the paper gives for it", () => {
    for (const x of ENG1_ITEMS) {
      const [answers, each] = BOARD.eng1[x.item.id];
      expect(x.item.each, x.item.id).toBe(each);
      expect([x.sets.length, x.models.length], x.item.id).toEqual([20, 8]);
      for (const { s, paper, slug } of eng1Sets(x)) {
        expect(paper.open.marks, slug).toBe(answers * each);
        if (x.shape === "gaps" || x.shape === "order") expect(paper.open.cues.length, slug).toBe(answers);
        if (x.shape === "read") expect(paper.read!.tasks.map((t) => [!!t.options, t.marks].join()), slug).toEqual(x.item.id === "passage" ? [...Array(5).fill("true,1"), ...Array(5).fill("false,2")] : paper.read!.form === "flow" ? Array(5).fill("false,2") : Array(10).fill("false,1"));
        expect("level" in s, slug).toBe(true);
      }
    }
  });
  for (const { id } of KIT_LIST.filter((k) => k.id !== "ict"))
    it(`${id}: each question is worth its unit's marks in the paper`, async () => {
      const c = await kitContent(id);
      for (const item of c.sets?.items ?? []) {
        expect(BOARD[id], item.id).toHaveProperty(item.id);
        const [answers, each] = BOARD[id][item.id];
        const marks = c.marks?.[item.module - c.kit.first];
        if (marks) expect([answers * each, worthOf(c, item)], item.id).toEqual([marks, marks]);
      }
    });
});

describe("a unit's check is a whole question of the paper", () => {
  it("English 2nd: every module, never picked questions (no MCQ: the board has none)", async () => {
    const c = await kitContent("eng2");
    for (const u of writtenUnits(c)) {
      const rounds = checkRounds(c, u.n);
      expect(rounds?.length, u.slug).toBeGreaterThanOrEqual(3);
      // No choices to pick from but the ones the board prints (a, an, the, ×).
      for (const slug of rounds!.flat()) expect(findSet(c.sets, slug)!.item.choices ?? [], slug).toEqual(slug.startsWith("articles") ? ["a", "an", "the", "×"] : []);
      // Nobody has met them in the practice lists.
      for (const slug of rounds!.flat()) expect(c.sets!.items.flatMap(practiceRows).some((r) => r.slug === slug)).toBe(false);
    }
  });
  it("English 1st: every chapter; a unit of the book asks question 1 on a passage of its own", async () => {
    const c = await kitContent("eng1");
    const own = new Set<string>();
    for (const u of writtenUnits(c)) {
      const rounds = checkRounds(c, u.n);
      expect(rounds?.length, u.slug).toBeGreaterThanOrEqual(2);
      for (const slug of rounds!.flat()) {
        expect(c.sets!.items.flatMap(practiceRows).some((r) => r.slug === slug), slug).toBe(false);
        if (u.n < 13) continue;
        expect([findSet(c.sets, slug)!.item.id, own.has(slug)], slug).toEqual(["passage", false]);
        own.add(slug);
      }
    }
    expect(own.size).toBe(26);
  });
  it("five grammar questions and three topics are kept for it", async () => {
    const c = await kitContent("eng2");
    for (const i of c.sets!.items) expect(checkRows(i).length, i.id).toBeGreaterThanOrEqual(i.write ? 3 : 5);
    expect(WRITE_ITEMS.length).toBe(4);
  });
});

import { describe, expect, it } from "vitest";

import { ictItems } from "../../../scripts/ict/sets";
import { mcqPaper, type McqSource } from "@/lib/course-kit/mcq-set";
import { markParts, type PartsSource } from "@/lib/course-kit/parts-set";

import { BEYOND_TERMS } from "./content/beyond";
import { CHECK_ITEMS, MODEL_CQ, MODEL_PRACTICAL, MODEL_WHOLE } from "./exam-papers";
import { parseMcqFile, STATEMENT_CHOICES } from "./mcq-source";

const items = ictItems();
const sets = items.flatMap((i) => i.sets.map((s) => ({ ...s, item: i })));
const mcqs = sets.filter((s) => s.item.mcq).map((s) => ({ slug: s.slug, use: s.use, source: s.answers as McqSource }));

describe("the MCQ parts of our own papers", () => {
  it("are 15 a check (two rounds a chapter) and 25 a model, in the board's three sorts", () => {
    expect(mcqs).toHaveLength(6 * 2 + 5);
    for (const { slug, use, source } of mcqs) {
      expect(source.tasks, slug).toHaveLength(use === "check" ? 15 : 25);
      expect(source.tasks.filter((t) => t.says).length, slug).toBeGreaterThanOrEqual(4);
      const stems = Map.groupBy(source.tasks.filter((t) => t.stem), (t) => t.stem);
      expect(stems.size, slug).toBeGreaterThanOrEqual(1);
      for (const [, list] of stems) expect(list, slug).toHaveLength(2);
      if (use === "model") expect(new Set(source.tasks.map((t) => t.unit)).size, slug).toBe(6);
    }
  });
  it("ask no question twice, and none from beyond the syllabus", () => {
    const all = mcqs.flatMap((m) => m.source.tasks.map((t) => [t.stem, t.q, ...(t.says ?? [])].join("|")));
    expect(new Set(all).size).toBe(all.length);
    for (const m of mcqs) for (const t of m.source.tasks) expect([t.stem, t.q, ...t.options, ...(t.says ?? [])].join("\n"), m.slug).not.toMatch(BEYOND_TERMS);
  });
  it("can't be guessed from where the right answer stands", () => {
    const all = mcqs.flatMap((m) => m.source.tasks);
    for (const list of [all.filter((t) => t.says), all.filter((t) => !t.says)])
      for (let a = 0; a < 4; a++) expect(list.filter((t) => t.a === a).length / list.length, `${a}`).toBeGreaterThan(0.18);
  });
  it("send neither key nor reason with the paper", () => {
    for (const { source } of mcqs) expect(JSON.stringify(mcqPaper(source))).not.toMatch(/"(a|why|unit)":/);
  });
  it("refuse a question that isn't whole", () => {
    expect(() => parseMcqFile("# 1\n? q\n+ a\n- b\n- c\n! w")).toThrow("Not a whole question");
    expect(() => parseMcqFile("# 1\n% s\n? q\n+ a\n- b\n- c\n- d\n! w\n# 2")).toThrow("fewer than two");
    expect(parseMcqFile("# 1\n@3\n? q\ni x\nii y\niii z\n= ii ও iii\n! w")[0][0]).toMatchObject({ a: 2, unit: 3, options: STATEMENT_CHOICES });
  });
});

describe("the model papers and checks", () => {
  const known = new Map(sets.map((s) => [s.slug, s]));
  it("name only questions that exist and that no practice list shows", () => {
    for (const slug of [...MODEL_WHOLE, ...MODEL_PRACTICAL].flat()) expect(known.get(slug)?.use, slug).toBe("model");
    for (const m of MODEL_CQ) expect(m).toHaveLength(8);
    expect(new Set(MODEL_CQ.flat()).size).toBe(40);
    for (const ids of Object.values(CHECK_ITEMS)) for (const id of ids) expect(items.find((i) => i.id === id)!.sets.filter((s) => s.use === "check"), id).toHaveLength(2);
  });
  it("have practicals of 25 marks in four parts, each mark with its point", () => {
    for (const slug of MODEL_PRACTICAL.flat()) {
      const s = known.get(slug)!.answers as PartsSource;
      expect(s.tasks.map((t) => t.marks), slug).toEqual([5, 10, 5, 5]);
      expect(s.tasks[1].tools, slug).toHaveLength(1);
      for (const p of markParts(s, []).parts) expect(p.model, slug).not.toMatch(/^\+ \d/m);
    }
  });
});

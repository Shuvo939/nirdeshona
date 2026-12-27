import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { packTotals, readPack } from "./schema";

const base = { slug: "test-pack-01", title: "Test pack", language: "en", level: "hsc", subject: "english" };

describe("question packs", () => {
  it("turns every question kind into rows with keys, options and rubrics", () => {
    const res = readPack({
      ...base,
      path: ["English 1st Paper", "Reading"],
      exam: { minutes: 30 },
      questions: [
        { type: "mcq", q: "Pick one", options: ["a", "b", "c", "d"], answer: 2 },
        { type: "tf", q: "Sky is blue.", answer: true },
        { type: "fill", q: "He is ___ honest man.", answer: ["an"] },
        { type: "grammar", q: "Make it passive: I wrote it.", answer: ["It was written by me."], model: "It was written by me." },
        { type: "written", q: "Summarise", model: "A summary", points: ["main idea", "conclusion"], marks: 10 },
        { type: "matching", q: "Match", pairs: [["cat", "animal"], ["rose", "flower"]] },
        {
          type: "passage",
          q: "A short passage.",
          parts: [
            { type: "mcq", q: "Main idea?", options: ["x", "y"], answer: 0 },
            { type: "short", q: "Why?", model: "Because", marks: 2 },
          ],
        },
      ],
    });
    expect("errors" in res).toBe(false);
    if ("errors" in res) return;
    const [mcq, tf, fill, grammar, written, matching, passage] = res.rows;
    expect(mcq.options.filter((o) => o.isCorrect).map((o) => o.text)).toEqual(["c"]);
    expect(tf.type).toBe("true_false");
    expect(fill.key?.accepted).toEqual(["an"]);
    expect(grammar.evaluation).toBe("hybrid");
    expect(written.rubric?.keyPoints).toHaveLength(2);
    expect(matching.options.map((o) => o.matchKey)).toEqual(["animal", "flower"]);
    expect(passage.type).toBe("comprehension");
    expect(passage.parts.map((p) => p.partLabel)).toEqual(["a", "b"]);
    expect(passage.parts[1].evaluation).toBe("ai");
    expect(passage.marks).toBe(3);
    expect(packTotals(res.rows)).toEqual({ questions: 7, answerable: 8, marks: 18 });
  });

  it("explains what is wrong", () => {
    const bad = readPack({ ...base, slug: "Bad Slug", questions: [] });
    expect("errors" in bad && bad.errors.join(" ")).toMatch(/slug/);
    const out = readPack({ ...base, questions: [{ type: "mcq", q: "x", options: ["a", "b"], answer: 5 }] });
    expect("errors" in out && out.errors[0]).toMatch(/outside the options/);
    const noKey = readPack({ ...base, questions: [{ type: "short", q: "x" }] });
    expect("errors" in noKey && noKey.errors[0]).toMatch(/answer.*model/);
  });
});

describe("exam-style packs", () => {
  it("turns cloze, table, flow and order questions into gap rows", () => {
    const res = readPack({
      ...base,
      version: 2,
      questions: [
        { type: "cloze", q: "He is {an|a} honest man. Price is $x_{1}$.", mode: "box", extra: ["the"], each: 0.5 },
        { type: "table", q: "Fill in the table.", head: ["Who", "What"], rows: [["Rahim", "{farmer}"], ["{Karim}", "teacher"]] },
        { type: "flow", q: "Flow chart", steps: ["Born in {1971}", "Went to {Dhaka}"] },
        { type: "order", q: "Rearrange", items: ["one", "two", "three", "four"] },
      ],
    });
    expect("errors" in res).toBe(false);
    if ("errors" in res) return;
    expect(res.pack.version).toBe(2);
    const [cloze, table, flow, order] = res.rows;
    expect(cloze.stem).toBe("He is [[1]] honest man. Price is $x_{1}$.");
    expect(cloze.key?.accepted).toEqual(["an||a"]);
    expect(cloze.display).toEqual({ kind: "cloze", mode: "box", bank: ["an", "the"] });
    expect(cloze.marks).toBe(0.5);
    expect(table.display).toEqual({ kind: "table", head: ["Who", "What"], rows: [["Rahim", "[[1]]"], ["[[2]]", "teacher"]] });
    expect(table.key?.accepted).toEqual(["farmer", "Karim"]);
    expect(flow.display).toEqual({ kind: "flow", steps: ["Born in [[1]]", "Went to [[2]]"] });
    expect(order.type).toBe("matching");
    expect(order.marks).toBe(4);
    expect(order.display).toEqual({ kind: "order" });
    expect(order.options.map((o) => o.matchKey)).not.toEqual(["1", "2", "3", "4"]);
    expect(order.options.map((o) => o.text).sort()).toEqual(["four", "one", "three", "two"]);
  });

  it("refuses a cloze without gaps", () => {
    const res = readPack({ ...base, questions: [{ type: "cloze", q: "nothing to fill" }] });
    expect("errors" in res && res.errors[0]).toMatch(/gaps/);
  });

  it("keeps the board of a past paper and of single questions", () => {
    const res = readPack({ ...base, board: { name: "dhaka", year: 2019 }, questions: [{ type: "tf", q: "A", answer: true }, { type: "tf", q: "B", answer: true, board: { name: "sylhet", year: 2023 } }, { type: "tf", q: "C", answer: true, board: [{ name: "dhaka", year: 2023 }, { name: "sylhet", year: 2017 }] }] });
    if ("errors" in res) throw new Error(res.errors.join());
    expect(res.pack.board).toEqual([{ name: "dhaka", year: 2019 }]);
    expect(res.rows.map((r) => r.board)).toEqual([null, [{ name: "sylhet", year: 2023 }], [{ name: "dhaka", year: 2023 }, { name: "sylhet", year: 2017 }]]);
  });
});

describe("board papers", () => {
  const DIR = "content/packs/hsc/ict";
  const papers = readdirSync(DIR).filter((f) => /^board-(?!chapter)/.test(f)).map((f) => [f, JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")) as { questions: unknown[] }] as const);
  it("are whole: a board's ICT paper always has 25 questions", () => {
    expect(papers.length).toBeGreaterThanOrEqual(11);
    expect(papers.filter(([, p]) => p.questions.length !== 25).map(([f]) => f)).toEqual([]);
  });
  it("give the mark for any option of a flawed question", () => {
    const res = readPack(papers.find(([f]) => f === "board-dhaka-2019.json")![1]);
    if ("errors" in res) throw new Error(res.errors.join());
    expect(res.rows[10]).toMatchObject({ type: "mcq_single" });
    expect(res.rows[10]!.options!.every((o) => o.isCorrect)).toBe(true);
  });
});

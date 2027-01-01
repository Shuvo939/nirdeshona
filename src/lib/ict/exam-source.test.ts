import { describe, expect, it } from "vitest";

import { markMcq, packMcq, unpackMcq, type McqSource } from "@/lib/course-kit/mcq-set";
import { answered, ANSWER_ROOM, askedWorth, markParts, packAnswers, partsPaper, ticked, unpackAnswers } from "@/lib/course-kit/parts-set";

import { ictItems } from "../../../scripts/ict/sets";
import { BOARD_PAPERS } from "./exam-source";

const all = ictItems().flatMap((i) => i.sets);
const creative = all.filter((s) => s.slug.startsWith("cq"));

describe("creative questions in the exam centre", () => {
  it("have four parts of 1, 2, 3 and 4 marks, each with an answer and points that add up", () => {
    expect(creative.length).toBeGreaterThan(50);
    for (const s of creative) {
      const { tasks } = s.answers as Parameters<typeof partsPaper>[0];
      expect(tasks.map((t) => t.marks), s.slug).toEqual([1, 2, 3, 4]);
      for (const t of tasks) {
        expect(t.model.trim().length, s.slug).toBeGreaterThan(10);
        expect(t.points.reduce((n, p) => n + p.m, 0), `${s.slug} ${t.label}`).toBe(t.marks);
      }
    }
  });

  it("have addresses of their own, and a real paper names only questions that exist", () => {
    const slugs = creative.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const p of BOARD_PAPERS) for (const s of p.sets) expect(slugs, `${p.en}: ${s}`).toContain(s);
  });

  it("send no answer with the question", () => {
    for (const s of creative) {
      const text = JSON.stringify(partsPaper(s.answers as Parameters<typeof partsPaper>[0]));
      expect(text).not.toMatch(/"(model|points)"/);
    }
  });
});

describe("answers in parts", () => {
  it("come back as they were written", () => {
    const list = [{ t: "DBMS কী" }, {}, { c: "#include <stdio.h>\n".repeat(60), lang: "c" as const }, { g: [["A", "B"], ["0", "1"]], n: 1 as const }];
    const kept = packAnswers(list)!;
    expect(unpackAnswers(kept, 4)).toEqual(list);
    expect(answered(kept, 4)).toEqual([true, false, true, true]);
  });

  it("are refused when they are too long, and empty when nothing is written", () => {
    expect(packAnswers([{ t: "ক".repeat(ANSWER_ROOM) }])).toBeNull();
    expect(packAnswers([{}, { t: "  " }])).toEqual([]);
    expect(unpackAnswers(["{not json"], 2)).toEqual([{}, {}]);
  });

  it("count only ticked points of the parts that were asked", () => {
    const { parts } = markParts(creative[0].answers as Parameters<typeof markParts>[0], []);
    const every = parts.flatMap((p, i) => p.points.map((_, k) => `${i}.${k}`));
    expect(ticked(parts, every)).toBe(10);
    expect(ticked(parts, every, "first")).toBe(askedWorth(10, "first"));
    expect(ticked(parts, every, "last")).toBe(askedWorth(10, "last"));
    expect(ticked(parts, [...every, "9.9", "0.7"])).toBe(10);
  });
});

describe("an MCQ part", () => {
  const source: McqSource = { id: "x", title: "x", level: 1, tasks: [0, 1, 2].map((a) => ({ q: "q", options: ["1", "2", "3", "4"], a, why: "w", unit: 1 })) };
  it("is marked by its key; no answer and an unknown letter are wrong", () => {
    expect(unpackMcq(packMcq([0, null, 3]), 3)).toEqual([0, null, 3]);
    expect(markMcq(source, packMcq([0, null, 3])).right).toBe(1);
    expect(markMcq(source, ["zzz"]).right).toBe(0);
    expect(markMcq(source, []).right).toBe(0);
  });
});

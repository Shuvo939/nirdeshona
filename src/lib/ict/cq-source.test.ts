import { readdirSync, readFileSync, existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { CHAPTERS } from "./content";
import { parseCqFile } from "./cq-source";

const DIR = "content/ict/board-cq";
const files = readdirSync(DIR).map((f) => ({ f, src: parseCqFile(readFileSync(`${DIR}/${f}`, "utf8")) }));

const OWN = "content/ict/cq";
const own = readdirSync(OWN).map((f) => ({ f, src: parseCqFile(readFileSync(`${OWN}/${f}`, "utf8")) }));
const flat = (pack: { questions: { q: string; parts: { q: string; model: string }[] }[] }) => pack.questions.map((q) => [q.q, ...q.parts.flatMap((p) => [p.q, p.model])]);

describe("our own creative questions", () => {
  it("the course and the packs are generated from the current source, with no board named", () => {
    for (const { f, src } of own) {
      const ch = Number(f.match(/^ch(\d)/)?.[1] ?? 0);
      const pack = JSON.parse(readFileSync(`content/packs/hsc/ict/${ch ? `cq-chapter-${ch}` : "creative-01"}.json`, "utf8"));
      expect(flat(pack)).toEqual(src.items.map((q) => [q.stem, ...q.parts.flatMap((p, k) => [p, q.answers![k]])]));
      if (ch) for (const q of src.items) expect(CHAPTERS[ch - 1].cq).toContainEqual({ stem: q.stem, parts: q.parts, answers: q.answers });
      expect(src.items.every((q) => !q.board && (!ch || q.chapter === ch))).toBe(true);
    }
  });
});

describe("board creative questions", () => {
  it("the course and the packs are generated from the current source (npx tsx scripts/content/ict-cq.ts)", () => {
    for (const { f, src } of files) {
      const pack = JSON.parse(readFileSync(`content/packs/hsc/ict/cq-${f.replace(".txt", ".json")}`, "utf8"));
      expect(pack.questions.map((q: { q: string; parts: { q: string; model: string }[] }) => [q.q, ...q.parts.flatMap((p) => [p.q, p.model])])).toEqual(src.items.map((q) => [q.stem, ...q.parts.flatMap((p, k) => [p, q.answers![k]])]));
      for (const q of src.items) expect(CHAPTERS[q.chapter - 1].cq).toContainEqual({ stem: q.stem, parts: q.parts, answers: q.answers, board: q.board });
    }
  });

  it("display formulas open and close on their own lines (else the rest of the answer turns into maths)", () => {
    for (const { src } of [...files, ...own]) for (const q of src.items) for (const a of [q.stem, ...q.answers!]) expect(a.split("\n").filter((l) => l.includes("$$") && l.trim() !== "$$")).toEqual([]);
  });

  it("every picture exists", () => {
    for (const { src } of [...files, ...own]) for (const q of src.items) for (const m of [q.stem, ...q.answers!].join("\n").matchAll(/!\[[^\]]+\]\((\/[^)]+)\)/g)) expect(existsSync(`public${m[1]}`), m[1]).toBe(true);
  });
});

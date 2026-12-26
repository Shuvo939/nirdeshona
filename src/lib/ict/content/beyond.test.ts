import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { pickChecks } from "../chapter-check";
import { BEYOND_LESSONS, BEYOND_PARTS, BEYOND_TERMS, holds } from "./beyond";
import { ALL_LESSONS, byKey, CHAPTERS } from ".";

describe("beyond the syllabus", () => {
  it("names lessons, blocks and questions that exist, each once", () => {
    for (const k of BEYOND_LESSONS) expect(byKey(k)?.lesson.extra, k).toBe(true);
    for (const [k, p] of Object.entries(BEYOND_PARTS)) {
      const l = byKey(k)?.lesson;
      expect(l, k).toBeTruthy();
      for (const w of p.blocks ?? []) expect(l!.blocks.filter((b) => holds(b, [w])).length, `${k}: ${w}`).toBe(1);
      for (const w of p.checks ?? []) expect(l!.checks.filter((q) => holds(q.q, [w])).length, `${k}: ${w}`).toBe(1);
    }
  });
  it("says so at the top of every whole lesson beyond it", () => {
    for (const { lesson, key } of ALL_LESSONS) if (lesson.extra) expect(lesson.blocks.some((b) => b.t === "note" && b.md.includes("সিলেবাসের বাইরে")), key).toBe(true);
  });
  it("keeps them out of the chapter check but in the lesson's own test", () => {
    for (const c of CHAPTERS) {
      const set = new Set(pickChecks(c.lessons));
      for (const l of c.lessons) for (const q of l.checks) if (l.extra || q.beyond) expect(set.has(q), `${l.slug}: ${q.q}`).toBe(false);
    }
    expect(byKey("ch4/css-basics")!.lesson.checks.length).toBeGreaterThan(5);
  });
  it("keeps them out of our own questions in the bank and the written practice", () => {
    const dir = "content/packs/hsc/ict";
    const ask = (q: { q?: string; parts?: { q: string }[] }) => [q.q, ...(q.parts ?? []).map((p) => p.q)].join("\n");
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".json") && !x.startsWith("board-")))
      for (const q of JSON.parse(readFileSync(`${dir}/${f}`, "utf8")).questions ?? []) expect(ask(q), f).not.toMatch(BEYOND_TERMS);
    for (const c of CHAPTERS) {
      for (const q of c.short ?? []) expect(q.q).not.toMatch(BEYOND_TERMS);
      for (const q of c.cq ?? []) if (!q.board) expect([q.stem, ...q.parts].join("\n")).not.toMatch(BEYOND_TERMS);
    }
  });
});

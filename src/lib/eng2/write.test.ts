import { describe, expect, it } from "vitest";

import { checkWriting, LEVELS3, wordsOf } from "@/lib/course-kit/write";

import { MODULES } from "./content";
import { LETTER_TOPICS } from "./content/write-letters";
import { COMPOSITION_TOPICS } from "./content/write-compositions";
import { PARAGRAPH_TOPICS } from "./content/write-paragraphs";
import { REPORT_TOPICS } from "./content/write-reports";
import { MODEL_COMPOSITIONS } from "./content/models/compositions";
import { MODEL_LETTERS } from "./content/models/letters";
import { MODEL_PARAGRAPHS } from "./content/models/paragraphs";
import { MODEL_REPORTS } from "./content/models/reports";
import { WRITE_LESSONS } from "./rules";
import { WRITE_ITEMS } from "./source";

describe.each([
  ["letters", LETTER_TOPICS, 8], ["reports", REPORT_TOPICS, 8], ["paragraphs", PARAGRAPH_TOPICS, 8], ["compositions", COMPOSITION_TOPICS, 8],
  ["model letters", MODEL_LETTERS, 10], ["model reports", MODEL_REPORTS, 10], ["model paragraphs", MODEL_PARAGRAPHS, 10], ["model compositions", MODEL_COMPOSITIONS, 10],
] as const)("writing topics: %s", (_, topics, count) => {
  it("its topics, three levels each, and every model answer passes the studio's own checks", () => {
    expect(topics).toHaveLength(count);
    const bad: string[] = [];
    for (const t of topics) {
      for (const k of LEVELS3) {
        const c = checkWriting(t.paper, t.models[k]!.text);
        for (const x of c) if (x.ok === false || (x.ok === null && k === "top" && x.id !== "end")) bad.push(`${t.id} ${k} ${x.id} ${x.n ?? ""} ${x.at?.join("; ") ?? ""}`);
        expect(t.models[k]!.why.length).toBeGreaterThanOrEqual(k === "top" ? 3 : 2);
      }
      const [a, b, d] = LEVELS3.map((k) => wordsOf(t.models[k]!.text).length);
      expect(d, t.id).toBeGreaterThan(Math.max(a, b));
      expect(t.paper.ideas.length).toBe(4);
      expect(t.paper.phrases.length).toBeGreaterThanOrEqual(5);
      for (const o of t.paper.openers) expect(o).toContain("___");
    }
    expect(bad).toEqual([]);
  });
});

it("a check leads to a lesson that exists", () => {
  for (const w of WRITE_ITEMS) {
    const slugs = MODULES[w.module].lessons.map((l) => l.slug);
    for (const slug of Object.values(WRITE_LESSONS[w.id] ?? {})) expect(slugs, w.id).toContain(slug);
  }
});

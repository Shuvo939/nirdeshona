import { describe, expect, it } from "vitest";

import { checkWriting, LEVELS3, wordsOf } from "@/lib/course-kit/write";

import { MODULES } from "./content";
import { LETTER_TOPICS } from "./content/write-letters";
import { COMPOSITION_TOPICS } from "./content/write-compositions";
import { PARAGRAPH_TOPICS } from "./content/write-paragraphs";
import { REPORT_TOPICS } from "./content/write-reports";
import { WRITE_LESSONS } from "./rules";
import { WRITE_ITEMS } from "./source";

describe.each([["letters", LETTER_TOPICS], ["reports", REPORT_TOPICS], ["paragraphs", PARAGRAPH_TOPICS], ["compositions", COMPOSITION_TOPICS]] as const)("writing topics: %s", (_, topics) => {
  it("eight topics, three levels each, and every model answer passes the studio's own checks", () => {
    expect(topics).toHaveLength(8);
    const bad: string[] = [];
    for (const t of topics) {
      for (const k of LEVELS3) {
        const c = checkWriting(t.paper, t.models[k].text);
        for (const x of c) if (x.ok === false || (x.ok === null && k === "top" && x.id !== "end")) bad.push(`${t.id} ${k} ${x.id} ${x.n ?? ""} ${x.at?.join("; ") ?? ""}`);
        expect(t.models[k].why.length).toBeGreaterThanOrEqual(k === "top" ? 3 : 2);
      }
      const [a, b, d] = LEVELS3.map((k) => wordsOf(t.models[k].text).length);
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

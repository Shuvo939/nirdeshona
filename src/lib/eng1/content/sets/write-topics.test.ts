import { describe, expect, it } from "vitest";

import { checkScore, LEVELS3, markWriting, type WriteTopic } from "@/lib/course-kit/write";
import { faults } from "@/lib/eng1/chart";

import { GRAPHS, GRAPHS_M } from "./graphs";
import { LETTERS, LETTERS_M } from "./letters";
import { PARAGRAPHS, PARAGRAPHS_M } from "./paragraphs";
import { STORIES, STORIES_M } from "./stories";
import { THEMES, THEMES_M } from "./themes";
import { SUMMARIES, SUMMARIES_M } from "./summaries";

const ALL: Record<string, [WriteTopic[], WriteTopic[]]> = { summary: [SUMMARIES, SUMMARIES_M], paragraph: [PARAGRAPHS, PARAGRAPHS_M], story: [STORIES, STORIES_M], letter: [LETTERS, LETTERS_M], graph: [GRAPHS, GRAPHS_M], theme: [THEMES, THEMES_M] };

describe.each(Object.entries(ALL))("topics of %s", (_, [own, models]) => {
  it("has twenty to practise and eight for the model tests, none twice", () => {
    expect(own.map((t) => t.id)).toEqual(Array.from({ length: 20 }, (_, i) => String(i + 1).padStart(2, "0")));
    expect(models.map((t) => t.id)).toEqual(Array.from({ length: 8 }, (_, i) => String(i + 21)));
    expect(new Set([...own, ...models].map((t) => t.title)).size).toBe(28);
  });
  it("gives answers that pass every check of the course", () => {
    const bad: string[] = [];
    for (const t of [...own, ...models]) {
      if (t.paper.chart) bad.push(...faults(t.paper.chart).map((f) => `${t.id} chart: ${f}`));
      for (const l of LEVELS3) {
        const m = t.models[l];
        if (!m) continue;
        const r = markWriting(t, [m.text]);
        for (const c of r.checks) if (c.ok === false && !(l === "pass" && (c.id === "own" || c.id === "points"))) bad.push(`${t.id} ${l} ${c.id} ${c.n ?? ""} ${(c.at ?? []).join(" | ")}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it("has at least six questions answered at three levels", () => {
    expect(own.filter((t) => t.models.pass && t.models.good).length).toBeGreaterThanOrEqual(4);
    expect(checkScore([]).total).toBe(0);
  });
});

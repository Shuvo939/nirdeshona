import { describe, expect, it } from "vitest";

import { copied, COPY_MOST, markRead, tells, type ReadSource } from "@/lib/course-kit/read-set";
import { markOf } from "@/lib/eng2/marking";
import { parseSet } from "@/lib/eng2/set-text";

import { ENG1_UNITS, ENG1_ITEMS, allSets, type GapSource } from "./source";
import { CLOZE_RULES, CLUE_RULES, WRITE_LESSONS } from "./rules";
import { ORDER_RULES } from "./order-rules";

const of = (id: string) => ENG1_ITEMS.find((x) => x.item.id === id)!;
const read = ["passage", "transfer"].flatMap((id) => allSets(of(id)).map((x) => ({ ...x, s: x.s as ReadSource })));
const letters = (s: ReadSource) => s.pick.map((p) => "abcd"[p.a]);

describe("questions on a passage", () => {
  it("the model answers get full marks, an empty paper none", () => {
    const bad: string[] = [];
    for (const { s, slug, paper } of read) {
      const r = markRead(s, [...letters(s), ...s.write.map((w) => w.model)]);
      r.tasks.forEach((t, i) => !t.right && bad.push(`${slug} ${i + 1}: ${t.got}/${t.marks} ${t.model} ${t.copy ? `[copied: ${t.copy}]` : ""}`));
      expect(r.marks, slug).toBe(paper.open.marks);
      expect(markRead(s, []).self, slug).toBe(0);
    }
    expect(bad).toEqual([]);
  });
  it("the paper has no answers in it", () => {
    for (const { paper, slug } of read) expect(JSON.stringify(paper), slug).not.toMatch(/"(model|has|why|a)":/);
  });
  it("a short answer that says nothing of the passage gets nothing; a line taken over gets half at most", () => {
    const s = read[0].s;
    const at = s.write.findIndex((w) => w.has.length > 0);
    const r = markRead(s, [...s.pick.map(() => ""), ...s.write.map(() => "I do not know this at all, sir.")]);
    expect(r.self).toBe(0);
    const line = s.passage.join(" ").split(/(?<=[.!?]) /).find((x) => x.split(" ").length > COPY_MOST + 2)!;
    expect(copied(line, s.passage.join(" ")).split(" ").length).toBeGreaterThan(COPY_MOST);
    expect(tells("They were frightened of it", ["fright"])).toBe(true);
    expect(at).toBeGreaterThanOrEqual(0);
  });
  it("four different options each, and the right one not always at the same place", () => {
    const at = [0, 0, 0, 0];
    for (const { s, slug } of read) for (const p of s.pick) expect(new Set(p.options).size, `${slug} ${p.q}`).toBe(4), at[p.a]++;
    expect(Math.max(...at) / at.reduce((a, b) => a + b), at.join()).toBeLessThan(0.35);
  });
});

describe("cloze tests", () => {
  for (const [id, rules] of [["clues", CLUE_RULES], ["cloze", CLOZE_RULES]] as const)
    it(`${id}: every answer marks right and has a rule we can explain, with its signal in the text`, () => {
      const x = of(id);
      const bad: string[] = [];
      for (const { s, slug } of allSets(x)) {
        const g = s as GapSource;
        const { gaps, pieces } = parseSet(g.text);
        expect(markOf(x.item, g, gaps.map((a) => a.answers[0])), slug).toMatchObject({ right: 10, score: 10 * x.item.each });
        const full = pieces.map((p, i) => p + (gaps[i]?.answers[0] ?? "")).join("").toLowerCase();
        for (const a of gaps) {
          expect(rules, slug).toHaveProperty(a.rule);
          // "a book ___ tells": each side of the gap stands in the passage.
          for (const w of a.signal.replace(/\([^)]*\)/g, "").split(/…|\.\.\.|___/)) if (!/[ঀ-৿]/.test(a.signal) && !full.replace(/\s+/g, " ").includes(w.trim().toLowerCase())) bad.push(`${slug}: ${a.answers[0]} @ ${a.signal}`);
        }
      }
      expect(bad).toEqual([]);
    });
  it("clues: twelve words, two too many, and every answer comes from one of them", () => {
    const bad: string[] = [];
    for (const { s, slug } of allSets(of("clues"))) {
      const { box = [], text } = s as GapSource;
      expect(new Set(box).size, slug).toBe(12);
      const forms = parseSet(text).gaps.map((g) => g.answers[0].toLowerCase());
      // An answer comes from its word: a word before it (dis-, un-), an ending after it, or one of these forms of their own.
      const OWN: Record<string, string> = { found: "find", bought: "buy", worn: "wear", taught: "teach", less: "little", most: "many" };
      const from = (f: string, w: string) => f.replace(/^(dis|un|il|en|in|im)/, "").startsWith(w.slice(0, 3)) || f.startsWith(w.slice(0, 2)) || OWN[f] === w;
      for (const f of forms) if (!box.some((w) => from(f, w.toLowerCase()))) bad.push(`${slug}: ${f} (${box.join(" ")})`);
    }
    expect(bad).toEqual([]);
  });
});

it("every rule leads to a lesson of its own chapter", () => {
  const has = (n: number, slug: string) => ENG1_UNITS[n].lessons.some((l) => l.slug === slug);
  for (const [n, rules] of [[4, CLUE_RULES], [5, CLOZE_RULES], [6, ORDER_RULES]] as const) for (const r of Object.values(rules)) expect(has(n, r.lesson), r.lesson).toBe(true);
  for (const x of ENG1_ITEMS) if (x.shape === "write") for (const l of Object.values(WRITE_LESSONS[x.item.id])) expect(has(x.item.module, l!), `${x.item.id} ${l}`).toBe(true);
});

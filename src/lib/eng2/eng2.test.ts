import { describe, expect, it } from "vitest";

import { VERB_SETS } from "./content/verb-sets";
import { VERB_RULES } from "./rules";
import { markSet, normEnglish, openSet, parseSet } from "./set-text";
import { MODULES } from "./content";
import { formName, formsOf, verbPhrase } from "./verbs";

describe("verb forms", () => {
  it("spells the forms", () => {
    const f = (v: string) => { const x = formsOf(v)!; return [x.s, x.past, x.pp, x.ing].join(" "); };
    expect(f("carry")).toBe("carries carried carried carrying");
    expect(f("play")).toBe("plays played played playing");
    expect(f("go")).toBe("goes went gone going");
    expect(f("lie")).toBe("lies lay lain lying");
    expect(f("die")).toBe("dies died died dying");
    expect(f("stop")).toBe("stops stopped stopped stopping");
    expect(f("begin")).toBe("begins began begun beginning");
    expect(f("agree")).toBe("agrees agreed agreed agreeing");
    expect(f("write")).toBe("writes wrote written writing");
    expect(f("teach")).toBe("teaches taught taught teaching");
    expect(f("free")).toBe("frees freed freed freeing");
    expect(f("obey")).toBe("obeys obeyed obeyed obeying");
    expect(formsOf("blorp")!.guess).toBe(true);
    expect(formsOf("two words")).toBeNull();
  });
  it("builds the tenses", () => {
    const v = (o: Partial<Parameters<typeof verbPhrase>[0]>) => { const x = verbPhrase({ verb: "write", subject: "She", tense: "present", passive: false, shape: "yes", ...o }); return x && [x.aux, x.main].filter(Boolean).join(" | "); };
    expect(v({})).toBe("writes");
    expect(v({ shape: "no" })).toBe("does not write");
    expect(v({ shape: "ask" })).toBe("does | write");
    expect(v({ tense: "present-perf", passive: true, subject: "It" })).toBe("has been written");
    expect(v({ tense: "past", subject: "They", passive: true, shape: "no" })).toBe("were not written");
    expect(v({ tense: "past", shape: "ask" })).toBe("did | write");
    expect(v({ tense: "future-perf", shape: "ask" })).toBe("will | have written");
    expect(v({ verb: "be", subject: "I" })).toBe("am");
    expect(v({ verb: "go", passive: true })).toBeNull();
  });
  it("names the form of an answer", () => {
    expect(formName("has gone", "go")).toBe("present perfect");
    expect(formName("to buy", "buy")).toBe("to + base form");
    expect(formName("was taken", "take")).toBe("passive");
    expect(formName("runing", "run")).toBeNull();
  });
});

describe("verb sets", () => {
  it("25 sets of ten gaps, each with a known rule and a signal", () => {
    expect(VERB_SETS).toHaveLength(25);
    expect(new Set(VERB_SETS.map((s) => s.id)).size).toBe(25);
    for (const s of VERB_SETS) {
      const { gaps } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(10);
      for (const g of gaps) {
        expect(Object.keys(VERB_RULES), `${s.id} ${g.cue}`).toContain(g.rule);
        expect(g.answers.length, `${s.id} ${g.cue}`).toBeGreaterThan(0);
        const f = formsOf(g.cue)!;
        expect(f.guess, g.cue).toBe(false);
        // The answer ends in a real form of the verb given.
        const forms = [f.base, f.s, f.past, f.pp, f.ing, ...(g.cue === "be" ? ["are", "were"] : []), ...(g.cue === "bear" ? ["born"] : []), ...(g.cue === "practise" ? ["practice"] : [])];
        for (const a of g.answers) expect(forms, `${s.id} ${g.cue}: ${a}`).toContain(a.toLowerCase().split(" ").at(-1));
      }
      // No gap directly before a full stop or comma with a space left in between.
      expect(s.text.replace(/\{[^}]+\}/g, "_"), s.id).not.toMatch(/_ [.,]/);
    }
  });
  it("covers every rule at least five times", () => {
    const n = new Map<string, number>();
    for (const s of VERB_SETS) for (const g of parseSet(s.text).gaps) n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
    for (const r of Object.keys(VERB_RULES).filter((x) => !["now", "future"].includes(x))) expect(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("never sends the answers to the browser", () => {
    for (const s of VERB_SETS) expect(JSON.stringify(openSet(s, 0.5))).not.toMatch(/[#@|]/);
  });
  it("marks: short forms, case and spaces don't matter", () => {
    expect(normEnglish("Doesn’t  go ")).toBe("does not go");
    const r = markSet(VERB_SETS[0], ["Gets", "wash", "to  prepare"]);
    expect(r.map((x) => x.right).slice(0, 4)).toEqual([true, false, true, false]);
  });
});

describe("module 5", () => {
  const m = MODULES[5];
  const slugs = m.lessons.map((l) => l.slug);
  it("ten lessons, each with twelve questions, two drawings, a summary and a memory aid", () => {
    expect(m.lessons).toHaveLength(10);
    for (const l of m.lessons) {
      const n = (t: string) => l.blocks.filter((b) => b.t === t).length;
      expect(l.checks.length, l.slug).toBeGreaterThanOrEqual(12);
      expect(n("figure"), l.slug).toBeGreaterThanOrEqual(2);
      expect(n("q"), l.slug).toBeGreaterThanOrEqual(2);
      for (const t of ["keys", "memory", "exam", "tricks", "example"]) expect(n(t), `${l.slug} ${t}`).toBe(1);
      for (const b of l.blocks) if (b.t === "table") expect(b.why, `${l.slug} ${b.caption}`).toHaveLength(b.rows.length - 1);
      for (const p of l.prereq ?? []) expect(slugs).toContain(p.replace("m5/", ""));
    }
  });
  it("lines set without Markdown carry no single star", () => {
    for (const l of m.lessons) {
      const plain = [...(l.mistakes ?? []), ...l.checks.flatMap((q) => [q.q, q.why]), ...l.blocks.flatMap((b) => (b.t === "exam" || b.t === "tricks" || b.t === "keys" ? b.items : b.t === "table" ? [...b.rows.flat(), ...(b.why ?? [])] : b.t === "example" ? [b.given, ...b.steps, b.answer] : []))];
      for (const x of plain) expect(x.replaceAll("**", ""), l.slug).not.toContain("*");
    }
  });
  it("every rule leads to a lesson, and no question comes twice", () => {
    for (const r of Object.values(VERB_RULES)) expect(slugs).toContain(r.lesson);
    const all = m.lessons.flatMap((l) => [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))]).filter((q) => q.q !== "কোন বাক্যটি ঠিক?").map((q) => q.q.toLowerCase());
    expect(all.filter((q, i) => all.indexOf(q) !== i)).toEqual([]);
  });
  it("every gap answer is made of a real form of the verb in brackets", () => {
    const bad: string[] = [];
    for (const l of m.lessons)
      for (const q of [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))]) {
        if (q.kind !== "fill") continue;
        expect(q.q.split("___").length, q.q).toBe(2);
        const cue = q.q.match(/___ \(([a-zA-Z ]+)\)/)?.[1].toLowerCase().split(" ").at(-1);
        if (!cue || cue === "can") continue;
        const f = formsOf(cue)!;
        const forms = [f.base, f.s, f.past, f.pp, f.ing, ...(cue === "be" ? ["is", "are", "was", "were"] : []), ...(cue === "burn" ? ["burned"] : []), ...(cue === "travel" ? ["travelling"] : [])];
        for (const a of q.accept) if (f.guess || !forms.includes(a.split(" ").at(-1)!)) bad.push(`${cue}: ${a}${f.guess ? " (guess)" : ""}`);
      }
    expect(bad).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";

import { frame, SHAPES, type Shape } from "./complete";
import { COMPLETE_SETS } from "./content/complete-sets";
import { MODEL_COMPLETE } from "./content/models/complete";
import { COMPLETE_RULES } from "./rules";
import { openSet, parseSet } from "./set-text";

describe("completing sentences", () => {
  it("25 sets of ten gaps, each with samples that pass their own frame", () => {
    expect(COMPLETE_SETS).toHaveLength(25);
    const n = new Map<string, number>(), bad: string[] = [];
    for (const s of [...COMPLETE_SETS, ...MODEL_COMPLETE]) {
      const { gaps } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(10);
      expect(JSON.stringify(openSet(s, 0.5))).not.toMatch(/[#@|~]/);
      for (const g of gaps) {
        expect(Object.keys(COMPLETE_RULES), s.id).toContain(g.rule);
        const shapes = g.frame!.split(",") as Shape[];
        for (const x of shapes) expect(SHAPES, `${s.id} ${g.signal}`).toContain(x);
        expect(g.answers.length, `${s.id} ${g.signal}`).toBeGreaterThanOrEqual(2);
        for (const a of g.answers) if (frame(shapes, a) !== "ok") bad.push(`${s.id} ${shapes}: ${a} -> ${frame(shapes, a)}`);
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
      }
    }
    expect(bad).toEqual([]);
    for (const r of Object.keys(COMPLETE_RULES)) expect(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it.each<[Shape, string[], string[]]>([
    ["past", ["stopped it", "we took action against it", "the government banned the thing", "did not go there", "knew how to swim", "our leaders thought about it", "we were aware of it", "everyone burst into laughter", "it was like a dream", "the work was finished", "our good work began", "removed the laws that are bad"], ["stop it", "will stop it", "is stopped", "we should stop", "we are aware of it", "we did not went", "he was go home", "we stops it", ""]],
    ["will", ["will pass", "you'll shine in life", "can never win", "will be punished", "will have a house", "people cannot survive", "he must be punished"], ["you will be fail", "would pass", "will passed", "passes", "will to go", "will have gone", "will"]],
    ["would", ["would fly", "could help the poor", "would not be sad", "would have a car", "I'd buy a car"], ["I would be go there", "I would bought a car", "will fly", "would flew", "would have flown", "flew"]],
    ["wouldhave", ["would have passed", "would not have died", "could have been a doctor", "might have easily won", "he could've passed", "he would have been saved"], ["he would be saved", "would pass", "will have passed", "had passed", "would have pass", "would have went"]],
    ["should", ["should fail", "he should miss it", "he fail", "you might fall"], ["should not fail", "will fail", "he fails", "he failed"]],
    ["can", ["can live", "we could see", "may not fall ill"], ["we lived", "to live", "can lived", ""]],
    ["to", ["to walk", "for me to lift", "to never return"], ["walking", "to walking", "to went", "walk"]],
    ["base", ["earn money", "help his father"], ["earning money", "to earn", "earned"]],
    ["phrase", ["working hard", "his illness", "being poor", "the rain", "a man who is rich"], ["he was ill", "to work", "it rains", "they are poor", "is ill"]],
    ["present", ["works hard", "he is honest", "cannot swim", "do not read", "you try", "put it down"], ["worked hard", "will work", "was late", "he would go"]],
    ["had", ["had gone", "he had never seen it"], ["went", "had went", "has gone"]],
    ["clause", ["he lived there", "she is ill", "the train left"], ["yes", ""]],
  ])("%s", (shape, good, wrong) => {
    for (const a of good) expect(frame([shape], a), `${shape}: ${a}`).toBe("ok");
    for (const a of wrong) expect(frame([shape], a), `${shape}: ${a}`).toBe("no");
  });
  it("says so when it does not know the word", () => {
    expect(frame(["will"], "will flabber")).toBe("unsure");
    expect(frame(["past"], "we flabber")).toBe("unsure");
  });
});

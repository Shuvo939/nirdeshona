import { describe, expect, it } from "vitest";

import { aboutTopics } from "./about";
import { buildVocab } from "./auto-topics";

const vocab = buildVocab([{ slug: "physics", nameBn: "পদার্থবিজ্ঞান", nameEn: "Physics" }]);

describe("interests from a member's own profile", () => {
  it("uses class, goal, sections and group", () => {
    const { topics } = aboutTopics({ level: "hsc", group: "science", goal: "job", interests: ["health"] }, vocab);
    expect(topics["lvl:hsc"]).toBe(3);
    expect(topics["sub:chemistry"]).toBeGreaterThan(0);
    expect(topics.career).toBeGreaterThan(0);
    expect(topics.nutrition).toBeGreaterThan(0);
  });
  it("lets chosen subjects stand in for the group", () => {
    const { topics } = aboutTopics({ group: "science", subjects: ["physics1"] }, vocab);
    expect(topics["sub:physics"]).toBe(2.5);
    expect(topics["sub:biology"]).toBeUndefined();
  });
  it("reads their own words", () => {
    const { topics, words } = aboutTopics({ text: "আমি পদার্থবিজ্ঞান পড়াই, স্কলারশিপ নিয়ে লিখি" }, vocab);
    expect(topics["sub:physics"]).toBeGreaterThan(0);
    expect(topics["study-abroad"]).toBeGreaterThan(0);
    expect(words["স্কলারশিপ"]).toBe(1);
  });
  it("says nothing about an empty profile", () => expect(aboutTopics({}, vocab)).toEqual({ topics: {}, words: {} }));
});

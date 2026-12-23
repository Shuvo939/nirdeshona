import { describe, expect, it } from "vitest";

import { autoTopics, buildVocab } from "./auto-topics";

const vocab = buildVocab([
  { slug: "math", nameBn: "গণিত", nameEn: "Mathematics" },
  { slug: "physics", nameBn: "পদার্থবিজ্ঞান", nameEn: "Physics" },
  { slug: "gk8", nameBn: "সাধারণ জ্ঞান ৮", nameEn: "GK 8" },
]);

describe("topics from a post's words", () => {
  it("finds subjects, everyday words and Bangla endings", () => {
    expect(autoTopics("গণিতে দ্রুত হিসাব করার কোনো ভালো অভ্যাস আছে?", vocab)).toContain("sub:math");
    expect(autoTopics("অঙ্কে আমি দুর্বল", vocab)).toEqual(["sub:math"]);
  });
  it("finds the exam level", () => {
    expect(autoTopics("HSC physics নিউটনের সূত্র", vocab)).toEqual(expect.arrayContaining(["lvl:hsc", "sub:physics"]));
  });
  it("matches English as whole words only", () => {
    expect(autoTopics("mathematician jokes", vocab)).not.toContain("sub:math");
  });
  it("merges numbered copies of a subject", () => {
    expect(autoTopics("সাধারণ জ্ঞান প্রশ্ন", vocab)).toContain("sub:gk");
  });
  it("finds nothing in unrelated text", () => {
    expect(autoTopics("আজ আবহাওয়া ভালো", vocab)).toEqual([]);
  });
});

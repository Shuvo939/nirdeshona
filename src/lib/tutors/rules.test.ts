import { describe, expect, it } from "vitest";

import { DISTRICTS } from "./places";
import { canMove, cleanSubjects, newTutorCode, normalizeCode, rankScore, statusAfterEdit, TutorInput } from "./rules";

const base = {
  headline: "গণিত ও পদার্থবিজ্ঞানের অভিজ্ঞ শিক্ষক",
  subjects: "গণিত, পদার্থবিজ্ঞান",
  levels: ["ssc"],
  mediums: ["bangla"],
  modes: ["home"],
  district: "dhaka",
  education: "BUET, EEE",
};

describe("tutor rules", () => {
  it("has all 64 districts once", () => {
    expect(DISTRICTS).toHaveLength(64);
    expect(new Set(DISTRICTS.map((d) => d[0])).size).toBe(64);
  });

  it("cleans subjects", () => {
    expect(cleanSubjects("গণিত, গণিত ,  Physics ,physics, x")).toEqual(["গণিত", "Physics"]);
    expect(cleanSubjects(Array.from({ length: 20 }, (_, i) => `Subject ${i}`))).toHaveLength(12);
  });

  it("validates a profile", () => {
    const ok = TutorInput.safeParse(base);
    expect(ok.success).toBe(true);
    expect(ok.data?.subjects).toEqual(["গণিত", "পদার্থবিজ্ঞান"]);
    expect(TutorInput.safeParse({ ...base, subjects: "" }).success).toBe(false);
    expect(TutorInput.safeParse({ ...base, district: "gotham" }).success).toBe(false);
    expect(TutorInput.safeParse({ ...base, feeMin: 8000, feeMax: 5000 }).success).toBe(false);
    expect(TutorInput.safeParse({ ...base, docKey: "articles/x.png" }).success).toBe(false);
    expect(TutorInput.safeParse({ ...base, docKey: "tutor-docs/2026/12/a.webp" }).success).toBe(true);
  });

  it("makes and reads codes", () => {
    expect(newTutorCode(() => 0)).toBe("NT10000");
    expect(newTutorCode(() => 0.99999)).toMatch(/^NT\d{5}$/);
    expect(normalizeCode(" nt 48213 ")).toBe("NT48213");
    expect(normalizeCode("NT4821")).toBeNull();
  });

  it("ranks many good reviews above a single perfect one", () => {
    expect(rankScore(5, 1)).toBeLessThan(rankScore(48, 10));
    expect(rankScore(0, 0)).toBe(4);
  });

  it("allows only sensible status moves", () => {
    expect(canMove("pending", "verified")).toBe(true);
    expect(canMove("pending", "rejected")).toBe(true);
    expect(canMove("verified", "rejected")).toBe(false);
    expect(canMove("verified", "suspended")).toBe(true);
    expect(canMove("suspended", "verified")).toBe(true);
    expect(statusAfterEdit("verified", false)).toBe("verified");
    expect(statusAfterEdit("verified", true)).toBe("pending");
    expect(statusAfterEdit("rejected", false)).toBe("pending");
    expect(statusAfterEdit("suspended", true)).toBe("suspended");
  });
});

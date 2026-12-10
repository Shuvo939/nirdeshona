import { describe, expect, it } from "vitest";

import { BADGE_RULES, ruleBadges } from "./badges";

const s = { articles: 1, certificates: 0, exams: 5, comments: 9 };

describe("ruleBadges", () => {
  it("uses the default thresholds", () => {
    expect(ruleBadges("student", s)).toEqual(["writer", "examiner"]);
    expect(ruleBadges("student", s, BADGE_RULES)).toEqual(["writer", "examiner"]);
  });
  it("follows admin-set thresholds", () => {
    expect(ruleBadges("student", s, { writer: 3, finisher: 1, examiner: 2, voice: 9 })).toEqual(["examiner", "voice"]);
  });
  it("adds the role badge first", () => {
    expect(ruleBadges("super_admin", { articles: 0, certificates: 0, exams: 0, comments: 0 })).toEqual(["team"]);
  });
});

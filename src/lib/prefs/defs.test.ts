import { describe, expect, it } from "vitest";

import { arrange, DEFAULT_PREFS, defaultHomeOrder, normalizePrefs, SHORTCUT_MAX, startPath } from "./defs";

describe("normalizePrefs", () => {
  it("falls back to the defaults for anything missing or wrong", () => {
    expect(normalizePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(normalizePrefs({ text: "huge", sathi: 3, chatHeads: "no" })).toEqual(DEFAULT_PREFS);
  });
  it("keeps four known tabs, filling holes from the defaults", () => {
    expect(normalizePrefs({ tabs: ["courses"] }).tabs).toEqual(["courses", "study", "feed", "blog"]);
    expect(normalizePrefs({ tabs: ["exams", "review", "feed"] }).tabs).toEqual(["study", "feed", "blog", "tutors"]); // the old default moves to the new one
    expect(normalizePrefs({ tabs: ["study", "feed", "blog"] }).tabs).toEqual(["study", "feed", "blog", "tutors"]); // a three-tab choice gains the fourth
    expect(normalizePrefs({ tabs: ["notes", "notes", "x", "tools", "qa", "feed", "blog"] }).tabs).toEqual(["notes", "tools", "qa", "feed"]);
  });
  it("caps shortcuts and allows none", () => {
    expect(normalizePrefs({ shortcuts: Array(20).fill(0).map((_, i) => ["exams", "practice", "review", "join", "courses", "qa", "results", "certificates", "saved", "notes"][i % 10]) }).shortcuts).toHaveLength(SHORTCUT_MAX);
    expect(normalizePrefs({ shortcuts: [] }).shortcuts).toEqual([]);
  });
});

describe("arrange", () => {
  it("puts the member's order first, keeps the rest in default order, drops hidden", () => {
    const d = defaultHomeOrder("student");
    expect(arrange(d, { order: ["reading", "qod"], hidden: ["teacher", "courses"] })).toEqual(["reading", "qod", "goal", "space", "shortcuts", "exams"]);
    expect(arrange(["a", "b"] as const, { order: ["z" as "a"], hidden: [] })).toEqual(["a", "b"]);
  });
  it("maps start pages", () => {
    expect(startPath("home")).toBe("");
    expect(startPath("feed")).toBe("/community");
  });
});

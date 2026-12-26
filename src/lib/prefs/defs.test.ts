import { describe, expect, it } from "vitest";

import { arrange, DEFAULT_PREFS, defaultHomeOrder, normalizePrefs, SHORTCUT_MAX, startPath } from "./defs";

describe("normalizePrefs", () => {
  it("falls back to the defaults for anything missing or wrong", () => {
    expect(normalizePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(normalizePrefs({ text: "huge", sathi: 3, chatHeads: "no" })).toEqual(DEFAULT_PREFS);
  });
  it("keeps three known tabs, filling holes from the defaults", () => {
    expect(normalizePrefs({ tabs: ["courses"] }).tabs).toEqual(["courses", "study", "feed"]);
    expect(normalizePrefs({ tabs: ["exams", "review", "feed"] }).tabs).toEqual(["study", "feed", "exams"]); // the old default moves to the new one
    expect(normalizePrefs({ tabs: ["study", "feed", "blog"] }).tabs).toEqual(["study", "feed", "exams"]); // the blog lives in the community now: exams takes its place
    expect(normalizePrefs({ tabs: ["study", "feed", "notes", "tools"] }).tabs).toEqual(["study", "feed", "notes"]); // a four-tab choice keeps three
    expect(normalizePrefs({ tabs: ["notes", "notes", "x", "tools", "qa", "feed"] }).tabs).toEqual(["notes", "tools", "feed"]);
  });
  it("caps shortcuts and allows none", () => {
    expect(normalizePrefs({ shortcuts: Array(20).fill(0).map((_, i) => ["exams", "practice", "review", "join", "courses", "leaderboard", "results", "certificates", "saved", "notes"][i % 10]) }).shortcuts).toHaveLength(SHORTCUT_MAX);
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

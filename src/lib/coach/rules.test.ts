import { describe, expect, it } from "vitest";

import { buildStats, digest, parsePlan, statsKey, topicName, type TopicRow } from "./rules";

const row = (id: string, answered: number, score: number, max: number, chapter: string | null = `ch-${id}`): TopicRow => ({
  subjectId: `s-${id}`,
  subject: `Subject ${id}`,
  chapterId: chapter ? `c-${id}` : null,
  chapter,
  answered,
  score,
  max,
  timeMs: answered * 30_000,
});

describe("buildStats", () => {
  const s = buildStats([row("a", 10, 3, 10), row("b", 8, 7.5, 8), row("c", 2, 0, 2), row("d", 6, 4.2, 6), row("e", 5, 2, 5, null)], { score: 8, max: 10 }, { score: 5, max: 10 });
  it("finds weak and strong topics among those with enough answers", () => {
    expect(s.weak.map((t) => t.subjectId)).toEqual(["s-a", "s-e"]);
    expect(s.strong.map((t) => t.subjectId)).toEqual(["s-b"]);
    expect(s.weak.some((t) => t.subjectId === "s-c")).toBe(false); // only 2 answers
  });
  it("totals answers, overall mark and trend", () => {
    expect(s.answered).toBe(31);
    expect(s.pct).toBeCloseTo(16.7 / 31, 3);
    expect(s.recentPct).toBe(0.8);
    expect(s.earlierPct).toBe(0.5);
    expect(s.topics[0].avgSec).toBe(30);
  });
  it("handles no answers", () => {
    const e = buildStats([], { score: 0, max: 0 }, { score: 0, max: 0 });
    expect(e).toMatchObject({ answered: 0, pct: null, weak: [], strong: [], recentPct: null });
  });
});

describe("digest and key", () => {
  const s = buildStats([row("a", 10, 3, 10)], { score: 0, max: 0 }, { score: 3, max: 10 });
  it("has topic names and numbers only", () => {
    const d = digest(s);
    expect(d).toContain("Subject a — ch-a: 30% of marks over 10 answers");
    expect(d).toContain("Last 14 days: no answers");
    expect(topicName({ subject: "X", chapter: null })).toBe("X");
  });
  it("changes when results change or language changes", () => {
    expect(statsKey(s, "bn")).not.toBe(statsKey(s, "en"));
    const s2 = buildStats([row("a", 11, 4, 11)], { score: 0, max: 0 }, { score: 3, max: 10 });
    expect(statsKey(s, "bn")).not.toBe(statsKey(s2, "bn"));
  });
});

describe("parsePlan", () => {
  it("keeps well-formed parts", () => {
    expect(parsePlan('```json\n{"summary":"ভালো","steps":["দিন ১", 2, {"day":3,"topic":"গণিত","activity":"practice","minutes":30,"text":"২০টি প্রশ্ন"}],"tips":[{"topic":"গণিত","tip":"রোজ ২০টি"},{"topic":1}]}\n```')).toEqual({
      summary: "ভালো",
      steps: ["দিন ১", { day: 3, topic: "গণিত", activity: "practice", minutes: 30, text: "২০টি প্রশ্ন" }],
      tips: [{ topic: "গণিত", tip: "রোজ ২০টি" }],
    });
    expect(parsePlan('{"steps":[]}')).toBeNull();
    expect(parsePlan("x")).toBeNull();
  });
});

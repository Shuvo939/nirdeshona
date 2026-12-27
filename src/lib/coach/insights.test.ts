import { describe, expect, it } from "vitest";

import { insights, type CoachExtras, type CoachStats, type TopicStat } from "./rules";

const topic = (o: Partial<TopicStat>): TopicStat => ({ key: "s:c", subjectId: "s", subject: "পদার্থ", chapterId: "c", chapter: "গতি", answered: 10, pct: 0.5, avgSec: 30, ...o });
const stats = (o: Partial<CoachStats> = {}): CoachStats => ({ answered: 50, pct: 0.6, topics: [], weak: [], strong: [], recentPct: null, earlierPct: null, ...o });
const extras = (o: Partial<CoachExtras> = {}): CoachExtras => ({ byType: [], byDifficulty: [], weeks: [], recent: [], due: 0, last14: 40, byHour: [], week: [], ...o });
const kinds = (s: CoachStats, x: CoachExtras) => insights(s, x).map((i) => i.kind);

describe("coach insights", () => {
  it("reports a real change in the last two weeks, not noise", () => {
    expect(kinds(stats({ recentPct: 0.7, earlierPct: 0.55 }), extras())).toEqual(["up"]);
    expect(kinds(stats({ recentPct: 0.5, earlierPct: 0.62 }), extras())).toEqual(["down"]);
    expect(kinds(stats({ recentPct: 0.6, earlierPct: 0.58 }), extras())).toEqual([]);
  });
  it("spots rushing: fast and mostly wrong", () => {
    const r = insights(stats({ topics: [topic({ avgSec: 12, pct: 0.4 })] }), extras());
    expect(r[0]).toMatchObject({ kind: "rushing", topic: "পদার্থ — গতি", sec: 12 });
  });
  it("flags guessing on true/false and the weakest other type", () => {
    const x = extras({ byType: [{ key: "true_false", answered: 20, pct: 0.55 }, { key: "fill_blank", answered: 12, pct: 0.4 }, { key: "mcq_single", answered: 30, pct: 0.8 }] });
    expect(insights(stats(), x)).toEqual([{ kind: "guessing", pct: 0.55 }, { kind: "type", type: "fill_blank", pct: 0.4 }]);
  });
  it("notes a big gap between easy and hard, revision due and too little practice", () => {
    const x = extras({ byDifficulty: [{ key: "easy", answered: 10, pct: 0.9 }, { key: "hard", answered: 6, pct: 0.4 }], due: 7, last14: 5 });
    expect(kinds(stats(), x)).toEqual(["hardGap", "due", "little"]);
  });
  it("never shows more than five", () => {
    const x = extras({ byType: [{ key: "true_false", answered: 20, pct: 0.5 }, { key: "numeric", answered: 20, pct: 0.3 }], byDifficulty: [{ key: "easy", answered: 9, pct: 0.9 }, { key: "hard", answered: 9, pct: 0.3 }], due: 3, last14: 2 });
    const s = stats({ recentPct: 0.8, earlierPct: 0.5, topics: [topic({ avgSec: 10, pct: 0.3 }), topic({ key: "x", avgSec: 120, pct: 0.7 })] });
    expect(insights(s, x)).toHaveLength(5);
  });
});

import { describe, expect, it } from "vitest";

import { buildWeek, compareWeeks, freePlace, itemsOn, missedItems, NO_WORK, provedBy, rearrange, share, startPath, type Board, type Session, type Task } from "./plan-items";

// 2026-12-28 is a Monday (weekday 1).
const MON = "2026-12-28";
const session = (o: Partial<Session> = {}): Session => ({ ...NO_WORK, id: "s", weekday: 1, startMin: 1080, minutes: 45, subject: "Physics", note: null, since: "2026-12-01", ...o });
const task = (o: Partial<Task> = {}): Task => ({ ...NO_WORK, id: "t", day: MON, startMin: null, minutes: 30, title: "Task", note: null, source: "self", done: false, auto: false, movedFrom: null, ...o });
const board = (o: Partial<Board> = {}): Board => ({ sessions: [], tasks: [], checks: [], past: [], ...o });

describe("a day's items", () => {
  it("weekly sessions and tasks by time, the ones without a time last", () => {
    const b = board({ sessions: [session(), session({ id: "x", weekday: 2 })], tasks: [task(), task({ id: "u", startMin: 600 })], checks: [{ id: "s", day: MON, auto: false }] });
    expect(itemsOn(b, MON).map((i) => [i.id, i.done])).toEqual([["u", false], ["s", true], ["t", false]]);
  });
  it("a session doesn't count before it was added", () => {
    const b = board({ sessions: [session({ since: MON })] });
    expect(itemsOn(b, "2026-12-21")).toEqual([]);
    expect(itemsOn(b, MON)).toHaveLength(1);
  });
  it("starts lead to the chapter's practice", () => {
    expect(startPath({ ...NO_WORK, activity: "practice", subjectId: "a", chapterId: "b" })).toBe("/exams/practice?subject=a&chapter=b");
    expect(startPath(NO_WORK)).toBeNull();
  });
});

describe("work that ticks itself", () => {
  const [item] = itemsOn(board({ sessions: [session({ activity: "practice", subjectId: "a", chapterId: "c" })] }), MON);
  const day = (n: number, chapterIds: string[]) => ({ day: MON, answers: [{ subjectId: "a", chapterIds, n }], reviews: 0, lessons: [], exams: 0 });
  it("enough answers in the chapter or below it", () => {
    expect(provedBy(item, day(5, ["c", "topic"]))).toBe(true);
    expect(provedBy(item, day(4, ["c"]))).toBe(false);
    expect(provedBy(item, day(9, ["other"]))).toBe(false);
  });
  it("reading is only ticked by hand", () => expect(provedBy({ ...item, activity: "read" }, day(50, ["c"]))).toBe(false));
});

describe("building a routine", () => {
  const words = { practice: "practice", read: "read", review: "Revision", exam: "Mock exam" };
  const days = [6, 0, 1, 2, 3].map((weekday) => ({ weekday, startMin: 1080, minutes: 110 }));
  const base = { subjects: [{ name: "Physics", subjectId: "p" }, { name: "Bangla", subjectId: "b" }], days, session: 45, breakMin: 10, daysLeft: 45, words };
  const weak = [{ subjectId: "p", chapterId: "c", name: "Dynamics", pct: 0.3 }];

  it("weak chapters get more time; revision and a mock exam have their place", () => {
    const w = buildWeek({ ...base, weak });
    expect(w).toHaveLength(10); // two a day
    const n = (f: (s: (typeof w)[number]) => boolean) => w.filter(f).length;
    expect(n((s) => s.subjectId === "p")).toBeGreaterThan(n((s) => s.subjectId === "b"));
    expect(n((s) => s.activity === "review")).toBe(1);
    expect(n((s) => s.activity === "exam")).toBe(1);
    expect(w.filter((s) => s.subjectId === "p").every((s) => s.chapterId === "c" && s.note?.startsWith("Dynamics"))).toBe(true);
  });
  it("nothing past midnight or without a subject", () => {
    expect(buildWeek({ ...base, weak, days: [{ weekday: 1, startMin: 23 * 60, minutes: 300 }] })).toHaveLength(1);
    expect(buildWeek({ ...base, weak, subjects: [{ name: " ", subjectId: null }] })).toEqual([]);
  });
  it("shares fairly", () => {
    expect(share([1, 1, 1], 2)).toEqual([1, 1, 0]);
    expect(share([1.5, 1], 5)).toEqual([3, 2]);
  });
  it("compares by subject", () => {
    expect(compareWeeks([{ subject: "Bangla", minutes: 60 }], [{ subject: "bangla ", minutes: 30 }, { subject: "Physics", minutes: 90 }])).toEqual([
      { name: "Physics", before: 0, after: 90 },
      { name: "Bangla", before: 60, after: 30 },
    ]);
  });
});

describe("missed sessions", () => {
  const b = board({ sessions: [session({ id: "a", weekday: 6 }), session({ id: "b", weekday: 0 }), session({ id: "c", weekday: 1 })], checks: [{ id: "b", day: "2026-12-27", auto: false }] });
  it("the last week's, without the ticked, the seen and the moved", () => {
    expect(missedItems(b, MON, null).map((i) => i.key)).toEqual(["c|2026-12-21", "a|2026-12-26"]);
    expect(missedItems(b, MON, "2026-12-25").map((i) => i.key)).toEqual(["a|2026-12-26"]);
    expect(missedItems({ ...b, tasks: [task({ movedFrom: "a|2026-12-26" })] }, MON, "2026-12-25")).toEqual([]);
  });
  it("get places that clash with nothing, one a day", () => {
    const placed = rearrange(missedItems(b, MON, null), b, MON, 20 * 60);
    expect(placed).toHaveLength(2);
    expect(new Set(placed.map((p) => p.day)).size).toBe(2);
    for (const p of placed) {
      if (p.day === MON) expect(p.startMin).toBeGreaterThanOrEqual(20 * 60 + 10);
      for (const i of itemsOn(b, p.day)) expect(p.startMin >= i.startMin! + i.minutes || p.startMin + p.item.minutes <= i.startMin!).toBe(true);
    }
  });
  it("a free place, or none late at night", () => {
    expect(freePlace(b, MON, 45, 1080)).toBe(1135);
    expect(freePlace(b, MON, 45, 23 * 60)).toBeNull();
  });
});

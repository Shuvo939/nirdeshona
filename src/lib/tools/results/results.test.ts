import { describe, expect, it } from "vitest";

import { bandOf } from "../grades";
import { newBoard, percentOf, readBoards, sumBoard, wayTo, type Board } from "./board";
import { num, round2 } from "./numbers";
import { cleanBands, SCALES, scaleOf } from "./scales";
import { needFor, newCourse, newSem, newUni, outlook, readUni, sumUni, type Uni } from "./uni";

const grades = (b: Board, letters: string[], opt = ""): Board => ({ ...b, by: "grade", rows: b.rows.map((r, i) => ({ ...r, letter: letters[i] ?? "" })), opt: { ...b.opt, letter: opt } });

describe("numbers", () => {
  it("reads both kinds of digits, and nothing else", () => {
    expect([num("৭৫"), num("3,5"), num("3."), num(""), num("1e9"), num("-3"), num("12x")]).toEqual([75, 3.5, 3, null, null, null, null]);
    expect(round2(3.745)).toBe(3.75);
    expect(round2(1.005)).toBe(1.01);
  });
});

describe("SSC and HSC", () => {
  it.each([["ssc", "science", 9], ["ssc", "commerce", 9], ["ssc", "humanities", 9], ["hsc", "science", 6], ["hsc", "commerce", 6], ["hsc", "humanities", 6]] as const)("%s %s has %i compulsory subjects, none twice", (exam, group, n) => {
    const b = newBoard(exam, group, "bn");
    expect(b.rows).toHaveLength(n);
    expect(new Set([...b.rows, b.opt].map((r) => r.slug)).size).toBe(n + 1);
    expect(b.opt.slug).toBeTruthy();
  });
  it("marks count out of the subject's own total", () => {
    const b = newBoard("ssc", "science", "bn");
    const ict = b.rows.find((r) => r.slug === "ict")!;
    expect(ict.full).toBe(50);
    expect(percentOf({ ...ict, mark: "৪০" })).toBe(80);
    expect(percentOf({ ...ict, mark: "51" })).toBeNull();
    expect(b.rows.find((r) => r.slug === "bangla")!.full).toBe(200);
    expect(newBoard("hsc", "science", "bn").rows.map((r) => r.full)).toEqual([200, 200, 100, 200, 200, 200]);
  });
  it("the fourth subject adds what is above 2, up to 5.00", () => {
    const b = newBoard("hsc", "science", "bn");
    // 25 points in 6 subjects and an A+ as the fourth: 28 / 6.
    expect(sumBoard(grades(b, ["A+", "A", "A", "A", "A", "A"], "A+"))).toMatchObject({ gpa: 4.67, letter: "A", withoutOptional: 4.17, done: 6, all: 6 });
    expect(sumBoard(grades(b, ["A+", "A+", "A+", "A", "A", "A"], "A+"))!.gpa).toBe(5);
    // A failed fourth subject takes nothing away.
    expect(sumBoard(grades(b, ["A", "A", "A", "A", "A", "A"], "F"))).toMatchObject({ gpa: 4, passed: true });
    expect(sumBoard(grades(b, ["A", "F", "A", "A", "A", "A"], "A+"))).toMatchObject({ gpa: 0, passed: false });
  });
  it("finds the fewest marks that reach a wished GPA", () => {
    const b = newBoard("hsc", "science", "bn");
    const marks = ["130", "158", "80", "160", "160", "160"]; // A- A A+ A+ A+ A+: 27.5 points
    const all: Board = { ...b, by: "marks", rows: b.rows.map((r, i) => ({ ...r, mark: marks[i] })), opt: { ...b.opt, mark: "120" } }; // A-: 1.5 more
    expect(sumBoard(all)!.gpa).toBe(4.83);
    // Two marks in English (A to A+) bring the missing point; Bangla would cost ten.
    expect(wayTo(all, 5)).toMatchObject({ kind: "steps", gpa: 5, steps: [{ from: "A", to: "A+", marks: 2 }] });
    expect(wayTo(all, 4.5)).toEqual({ kind: "there" });
    expect(wayTo(all, 6)).toBeNull();
  });
  it("a failed subject has to be passed first, and what is not known yet is asked of the rest", () => {
    const b = newBoard("hsc", "science", "bn");
    const failed = wayTo(grades(b, ["A", "F", "A", "A", "A", "A"]), 3);
    expect(failed).toMatchObject({ kind: "steps", steps: [{ from: "F", to: "D", marks: 66 }] });
    expect(wayTo(grades(b, ["A+", "A+", "A", "A"]), 4.5)).toEqual({ kind: "rest", left: 2, point: 4.5, letter: "A+" });
    expect(wayTo(grades(b, ["C", "C", "C", "C"]), 5)).toMatchObject({ kind: "no" });
    expect(wayTo(b, 5)).toBeNull();
  });
  it("every way it gives really reaches the wish", () => {
    const L = ["A+", "A", "A-", "B", "C", "D", "F"];
    for (let seed = 1; seed < 60; seed++) {
      const at = (i: number) => L[(seed * 7 + i * i * 3 + seed * i) % 7];
      const b = grades(newBoard("hsc", "humanities", "en"), [0, 1, 2, 3, 4, 5].map(at), at(9));
      for (const goal of [2, 3.5, 4.33, 5]) {
        const w = wayTo(b, goal)!;
        if (w.kind !== "steps") continue;
        const up = (r: Board["opt"]) => ({ ...r, letter: w.steps.find((s) => s.row.id === r.id)?.to ?? r.letter });
        const after = sumBoard({ ...b, rows: b.rows.map(up), opt: up(b.opt) })!;
        expect(after.gpa).toBe(w.gpa);
        expect(after.gpa).toBeGreaterThanOrEqual(goal);
      }
    }
  });
  it("another group keeps what was typed for the same subjects", () => {
    const b = newBoard("ssc", "science", "bn");
    b.rows[0].mark = "150";
    expect(newBoard("ssc", "humanities", "bn", b).rows[0].mark).toBe("150");
    expect(newBoard("hsc", "science", "bn", b).rows[0].mark).toBe("");
  });
  it("opens what the old calculator had kept", () => {
    const kept: Record<string, string> = { "nd.tools.gpa.rows.v1": JSON.stringify([{ id: 1, name: "বাংলা", mark: "80", letter: "" }]), "nd.tools.gpa.by.v1": '"marks"' };
    expect(sumBoard(readBoards((k) => kept[k] ?? null, "bn").ssc!)!.gpa).toBe(5);
    expect(readBoards(() => "{broken", "bn").ssc!.rows).toHaveLength(9);
  });
});

describe("university", () => {
  it("each rule goes down to an F at 0, and says where it was read", () => {
    for (const s of SCALES) {
      expect(s.bands.at(-1)).toMatchObject({ min: 0, point: 0 });
      for (let i = 1; i < s.bands.length; i++) {
        expect(s.bands[i].min).toBeLessThan(s.bands[i - 1].min);
        expect(s.bands[i].point).toBeLessThan(s.bands[i - 1].point);
      }
      if (s.id !== "own") expect(s.source?.url).toMatch(/^https?:/);
    }
  });
  it.each([["ugc", 79, 3.75], ["ugc", 40, 2], ["nsu", 92, 3.7], ["nsu", 59, 0], ["aiub", 85, 3.75], ["aiub", 50, 2.25], ["aiub-old", 53, 1], ["uiu", 89, 3.67], ["uiu", 54, 0]] as const)("%s: %i marks is %f", (id, mark, point) => {
    expect(bandOf(mark, scaleOf(id).bands).point).toBe(point);
  });
  const uni = (over: Partial<Uni> = {}): Uni => ({
    ...newUni(),
    sems: [
      { ...newSem("courses", 0), courses: [{ ...newCourse("3"), letter: "A+" }, { ...newCourse("3"), letter: "B" }, { ...newCourse("1.5"), letter: "F" }] },
      { ...newSem("total"), gpa: "3.50", credits: "15" },
    ],
    ...over,
  });
  it("weighs by credit, semester by semester", () => {
    // (12 + 9 + 0) / 7.5 = 2.80, then (21 + 52.5) / 22.5 = 3.27
    expect(sumUni(uni())).toMatchObject({ cgpa: 3.27, credits: 22.5, earned: 21, points: [{ gpa: 2.8, cgpa: 2.8 }, { gpa: 3.5, cgpa: 3.27 }] });
    // Where an F is left out until it is passed: 21 / 6, then 73.5 / 21.
    expect(sumUni(uni({ countF: false }))).toMatchObject({ cgpa: 3.5, credits: 21, points: [{ gpa: 3.5 }, { cgpa: 3.5 }] });
    const again = uni();
    again.sems[0].courses[2].again = true;
    expect(sumUni(again)!.cgpa).toBe(3.5);
    expect(sumUni(newUni())).toBeNull();
  });
  it("says what the rest must bring, never too little", () => {
    const u = uni();
    const n = needFor(u, 3.5, 22.5)!;
    expect(n).toEqual({ kind: "need", gpa: 3.74 }); // (3.5 × 45 − 73.5) / 22.5 = 3.7333
    expect(needFor(u, 3.9, 10)).toMatchObject({ kind: "no", most: 3.49 });
    expect(needFor(u, 1, 5)).toEqual({ kind: "there" });
    expect(needFor(u, 5, 10)).toBeNull();
    expect(outlook(u, 22.5)[0]).toEqual({ gpa: 4, cgpa: 3.63 });
  });
  it("a rule of one's own is put in order", () => {
    expect(cleanBands([{ letter: "F", min: 5, point: 0 }, { letter: "A", min: 70, point: 4 }, { letter: "A", min: 60, point: 3 }, { letter: "X", min: 400, point: 1 }])).toEqual([{ letter: "A", min: 70, point: 4 }, { letter: "F", min: 0, point: 0 }]);
    expect(cleanBands([{ letter: "A", min: 1, point: 1 }])).toBeNull();
  });
  it("opens what the old calculator had kept", () => {
    const kept: Record<string, string> = {
      "nd.tools.cgpa.rows.v1": JSON.stringify([{ id: 1, name: "x", credit: "3", letter: "A+" }]),
      "nd.tools.cgpa.prev.v1": JSON.stringify({ cgpa: "3.50", credits: "3" }),
    };
    expect(sumUni(readUni((k) => kept[k] ?? null))).toMatchObject({ cgpa: 3.75, credits: 6 });
    expect(readUni(() => "[").sems).toHaveLength(1);
  });
});

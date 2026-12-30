import { bandOf, type Band } from "@/lib/tools/grades";

import { newId, num, round2, str } from "./numbers";
import { cleanBands, SCALES, scaleOf, topPoint, type ScaleId } from "./scales";

/* University results (pure): every semester with its courses or only its total, the CGPA, and what is still needed. */
export type Course = { id: number; name: string; credit: string; letter: string; mark: string; /** Taken again later: this one does not count. */ again?: boolean };
export type Sem = { id: number; name: string; /** "total": only the GPA and the credits of the whole semester. */ mode: "courses" | "total"; courses: Course[]; gpa: string; credits: string };
export type Uni = { scale: ScaleId; own: Band[]; by: "grade" | "marks"; /** Does an F lower the CGPA until the course is passed? */ countF: boolean; sems: Sem[]; goal: string; rest: string };
export const UNI_KEY = "nd.cgpa.v2";
export const MAX_SEMS = 16;
export const MAX_COURSES = 15;

export const newCourse = (credit = "3"): Course => ({ id: newId(), name: "", credit, letter: "", mark: "" });
export const newSem = (mode: Sem["mode"] = "courses", courses = 5): Sem => ({ id: newId(), name: "", mode, courses: Array.from({ length: courses }, () => newCourse()), gpa: "", credits: "" });
export const newUni = (): Uni => ({ scale: "ugc", own: scaleOf("own").bands, by: "grade", countF: true, sems: [newSem()], goal: "", rest: "" });
export const bandsOf = (u: Uni) => (u.scale === "own" ? u.own : scaleOf(u.scale).bands);

export function courseBand(c: Course, by: Uni["by"], bands: Band[]): Band | null {
  if (by === "grade") return bands.find((b) => b.letter === c.letter) ?? null;
  const m = num(c.mark);
  return m === null || m > 100 ? null : bandOf(m, bands);
}
type Sum = { points: number; credits: number; earned: number };
export function sumSem(s: Sem, u: Uni): Sum | null {
  const bands = bandsOf(u);
  if (s.mode === "total") {
    const [g, c] = [num(s.gpa), num(s.credits)];
    return g === null || !c || g > topPoint(bands) ? null : { points: g * c, credits: c, earned: c };
  }
  const sum: Sum = { points: 0, credits: 0, earned: 0 };
  let any = false;
  for (const c of s.courses) {
    const credit = num(c.credit);
    const band = courseBand(c, u.by, bands);
    if (!credit || !band || c.again) continue;
    any = true;
    if (!band.point && !u.countF) continue;
    sum.points += credit * band.point;
    sum.credits += credit;
    if (band.point) sum.earned += credit;
  }
  return any ? sum : null;
}
export type Point = { sem: Sem; at: number; gpa: number | null; cgpa: number; credits: number };
export type UniSum = { cgpa: number; credits: number; earned: number; points: Point[] };
export function sumUni(u: Uni): UniSum | null {
  let [points, credits, earned] = [0, 0, 0];
  const out: Point[] = [];
  u.sems.forEach((sem, at) => {
    const s = sumSem(sem, u);
    if (!s) return;
    points += s.points;
    credits += s.credits;
    earned += s.earned;
    if (credits) out.push({ sem, at, gpa: s.credits ? round2(s.points / s.credits) : null, cgpa: round2(points / credits), credits: round2(s.credits) });
  });
  return credits ? { cgpa: round2(points / credits), credits: round2(credits), earned: round2(earned), points: out } : null;
}

export type Need = { kind: "there" } | { kind: "need"; gpa: number } | { kind: "no"; most: number };
/** The GPA the remaining credits must bring; worked out from the points, not from the rounded CGPA. */
export function needFor(u: Uni, goal: number, rest: number): Need | null {
  const top = topPoint(bandsOf(u));
  const sums = u.sems.map((s) => sumSem(s, u)).filter((s) => !!s);
  const [points, credits] = [sums.reduce((n, s) => n + s.points, 0), sums.reduce((n, s) => n + s.credits, 0)];
  if (!credits || !(rest > 0 && rest <= 400) || !(goal > 0 && goal <= top)) return null;
  const need = (goal * (credits + rest) - points) / rest;
  if (need <= 0) return { kind: "there" };
  if (need > top + 1e-9) return { kind: "no", most: round2((points + top * rest) / (credits + rest)) };
  // Never promised too low: 3.501 is shown as 3.51.
  return { kind: "need", gpa: Math.ceil(need * 100 - 1e-6) / 100 };
}
/** "If I get this from now on": the final CGPA for a few usual results. */
export function outlook(u: Uni, rest: number): { gpa: number; cgpa: number }[] {
  const s = sumUni(u);
  if (!s || !(rest > 0 && rest <= 400)) return [];
  const sums = u.sems.map((x) => sumSem(x, u)).filter((x) => !!x);
  const points = sums.reduce((n, x) => n + x.points, 0);
  const top = topPoint(bandsOf(u));
  return [top, top - 0.25, top - 0.5, top - 1].map((gpa) => ({ gpa, cgpa: round2((points + gpa * rest) / (s.credits + rest)) }));
}

export function parseUni(raw: unknown): Uni | null {
  const u = (raw ?? {}) as Record<string, unknown>;
  if (!Array.isArray(u.sems) || !u.sems.length) return null;
  const sems = u.sems.slice(0, MAX_SEMS).map((v): Sem => {
    const s = (v ?? {}) as Record<string, unknown>;
    const courses = (Array.isArray(s.courses) ? s.courses : []).slice(0, MAX_COURSES).map((w): Course => {
      const c = (w ?? {}) as Record<string, unknown>;
      return { id: Number(c.id) || newId(), name: str(c.name, 80), credit: str(c.credit, 5), letter: str(c.letter, 4), mark: str(c.mark, 6), ...(c.again === true ? { again: true } : {}) };
    });
    return { id: Number(s.id) || newId(), name: str(s.name, 40), mode: s.mode === "total" ? "total" : "courses", courses, gpa: str(s.gpa, 5), credits: str(s.credits, 6) };
  });
  return { scale: SCALES.some((s) => s.id === u.scale) ? (u.scale as ScaleId) : "ugc", own: cleanBands(u.own) ?? scaleOf("own").bands, by: u.by === "marks" ? "marks" : "grade", countF: u.countF !== false, sems, goal: str(u.goal, 5), rest: str(u.rest, 5) };
}
/** Also what the calculator of before had kept: its earlier semesters become one total. */
export function readUni(get: (key: string) => string | null): Uni {
  const json = (key: string) => {
    try {
      return JSON.parse(get(key) ?? "null");
    } catch {
      return null;
    }
  };
  const now = parseUni(json(UNI_KEY));
  if (now) return now;
  const u = newUni();
  const rows = json("nd.tools.cgpa.rows.v1");
  const prev = json("nd.tools.cgpa.prev.v1");
  const goal = json("nd.tools.cgpa.goal.v1");
  const old = Array.isArray(rows) && rows.some((r) => r?.letter) ? parseUni({ sems: [{ courses: rows }] }) : null;
  const before = str(prev?.cgpa, 5) && str(prev?.credits, 6) ? { ...newSem("total"), gpa: str(prev.cgpa, 5), credits: str(prev.credits, 6) } : null;
  return { ...u, sems: [...(before ? [before] : []), ...(old?.sems ?? u.sems)], goal: str(goal?.target, 5), rest: str(goal?.remaining, 5) };
}

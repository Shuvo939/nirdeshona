import { bandOf, BOARD_BANDS, boardGpa, type BoardResult } from "@/lib/tools/grades";
import { subjectChoices, type SubjectName } from "@/lib/syllabus/choices";
import { GROUPS, type Group } from "@/lib/syllabus/groups";

import { newId, num, str } from "./numbers";

/*
 * SSC and HSC results (pure): the subjects of a class and group, the GPA with the fourth subject, and the
 * shortest way to a wished GPA. The sums themselves are in lib/tools/grades.
 */
export type Exam = "ssc" | "hsc";
/** `full`: marks of the whole subject. `slot`: this place is chosen from the group's list. */
export type Row = { id: number; slug: string; name: string; full: number; mark: string; letter: string; slot?: boolean };
export type Board = { exam: Exam; group: Group; by: "marks" | "grade"; rows: Row[]; opt: Row; useOpt: boolean; goal: string };
export const BOARD_KEY = "nd.gpa.v2";

/** Two papers are one subject with 200 marks; ICT is half a subject at SSC. */
const FULL: Record<Exam, (slug: string) => number> = { ssc: (s) => (s === "ict" ? 50 : s === "bangla" || s === "english" ? 200 : 100), hsc: (s) => (s === "ict" ? 100 : 200) };
/** How many of the choosable subjects are compulsory for the student, besides the fourth. */
const PICKS: Record<Exam, Record<Group, number>> = { ssc: { science: 1, commerce: 0, humanities: 3 }, hsc: { science: 1, commerce: 1, humanities: 3 } };

const row = (exam: Exam, s: SubjectName | undefined, lang: "bn" | "en", slot?: boolean): Row => ({ id: newId(), slug: s?.slug ?? "", name: s?.[lang] ?? "", full: s ? FULL[exam](s.slug) : 100, mark: "", letter: "", ...(slot ? { slot } : {}) });

export function newBoard(exam: Exam, group: Group, lang: "bn" | "en", old?: Board): Board {
  const { all, choose } = subjectChoices(exam, group)!;
  const n = PICKS[exam][group];
  const fresh = { rows: [...all.map((s) => row(exam, s, lang)), ...choose.slice(0, n).map((s) => row(exam, s, lang, true))], opt: row(exam, choose[n], lang, true) };
  // What was typed for a subject stays with it when the group is changed.
  const had = old?.exam === exam ? new Map([...old.rows, old.opt].filter((r) => r.slug).map((r) => [r.slug, r])) : new Map<string, Row>();
  const keep = (r: Row) => { const o = had.get(r.slug); return o ? { ...r, mark: o.mark, letter: o.letter } : r; };
  return { exam, group, by: old?.by ?? "marks", rows: fresh.rows.map(keep), opt: keep(fresh.opt), useOpt: old?.useOpt ?? true, goal: old?.goal ?? "" };
}
export function pickSubject(exam: Exam, r: Row, s: SubjectName, lang: "bn" | "en"): Row {
  return { ...r, slug: s.slug, name: s[lang], full: FULL[exam](s.slug), mark: "", letter: "" };
}

/** Marks out of the subject's own total, as a part of 100; null when nothing usable is typed. */
export function percentOf(r: Row): number | null {
  const m = num(r.mark);
  return m === null || m > r.full || r.full <= 0 ? null : (m / r.full) * 100;
}
export const tooMuch = (r: Row) => (num(r.mark) ?? 0) > r.full;
export function bandFor(r: Row, by: Board["by"]) {
  if (by === "grade") return BOARD_BANDS.find((b) => b.letter === r.letter) ?? null;
  const p = percentOf(r);
  return p === null ? null : bandOf(p, BOARD_BANDS);
}

export type BoardSum = BoardResult & { /** Subjects with a result, of all. */ done: number; all: number; failed: string[] };
export function sumBoard(b: Board): BoardSum | null {
  const got = b.rows.map((r) => ({ r, band: bandFor(r, b.by) })).filter((x) => x.band);
  const opt = b.useOpt ? bandFor(b.opt, b.by) : null;
  const res = boardGpa(got.map((x) => ({ point: x.band!.point })), opt && { point: opt.point });
  return res && { ...res, done: got.length, all: b.rows.length, failed: got.filter((x) => !x.band!.point).map((x) => x.r.name) };
}

export type Step = { row: Row; from: string; to: string; /** Marks of that subject still to get. */ marks: number };
export type Way =
  | { kind: "there" }
  /** Some subjects have no result yet: the points each of them needs on average. */
  | { kind: "rest"; left: number; point: number; letter: string }
  | { kind: "steps"; steps: Step[]; gpa: number }
  | { kind: "no"; most: number };

/** What it takes to reach `goal`: the fewest marks in all when every subject has a result, else what the rest must bring. */
export function wayTo(b: Board, goal: number): Way | null {
  if (!(goal > 1 && goal <= 5)) return null;
  const got = b.rows.map((r) => ({ r, band: bandFor(r, b.by) }));
  const n = got.length;
  const done = got.filter((x) => x.band);
  if (!done.length) return null;
  const opt = b.useOpt ? bandFor(b.opt, b.by) : null;
  const gpaOf = (points: number[], o: number | null) => boardGpa(points.map((point) => ({ point })), o === null ? null : { point: o })!;
  if (done.length < n) {
    const left = n - done.length;
    const points = done.map((x) => x.band!.point);
    const all = [...new Set(BOARD_BANDS.map((x) => x.point))].filter((p) => p > 0).sort((a, c) => a - c);
    const best = gpaOf([...points.map((p) => Math.max(p, 1)), ...Array<number>(left).fill(5)], opt?.point ?? null);
    if (points.includes(0) || best.gpa < goal) return { kind: "no", most: points.includes(0) ? 0 : best.gpa };
    // The mean the rest must have: whole subjects can mix grades, so it is a number, with the grade that surely does it.
    const sure = all.find((p) => gpaOf([...points, ...Array<number>(left).fill(p)], opt?.point ?? null).gpa >= goal)!;
    const need = goal * n - points.reduce((s, p) => s + p, 0) - Math.max(0, (opt?.point ?? 0) - 2);
    return { kind: "rest", left, point: Math.max(1, Math.ceil((need / left) * 100 - 1e-6) / 100), letter: BOARD_BANDS.find((x) => x.point === sure)!.letter };
  }
  const now = gpaOf(done.map((x) => x.band!.point), opt?.point ?? null);
  if (now.passed && now.gpa >= goal) return { kind: "there" };
  // Each subject may stay or go up to any higher grade; the cheapest set that brings enough half points.
  type Move = { gain: number; cost: number; step?: Step };
  const moves = (r: Row, band: { min: number; point: number; letter: string }, optional: boolean): Move[] => {
    const at = b.by === "marks" ? percentOf(r)! : band.min;
    const worth = (p: number) => Math.round((optional ? Math.max(0, p - 2) : p) * 2);
    const up = BOARD_BANDS.filter((x) => x.point > band.point).map((x) => ({ gain: worth(x.point) - worth(band.point), cost: Math.ceil(((x.min - at) * r.full) / 100 - 1e-6), step: { row: r, from: band.letter, to: x.letter, marks: 0 } }));
    const list: Move[] = up.filter((m) => m.gain > 0).map((m) => ({ ...m, step: { ...m.step, marks: m.cost } }));
    // A failed compulsory subject can't stay as it is.
    return !optional && band.point === 0 ? list : [{ gain: 0, cost: 0 }, ...list];
  };
  const subjects = [...done.map((x) => moves(x.r, x.band!, false)), ...(opt ? [moves(b.opt, opt, true)] : [])];
  let ways = new Map<number, { cost: number; steps: Step[] }>([[0, { cost: 0, steps: [] }]]);
  for (const list of subjects) {
    const next = new Map<number, { cost: number; steps: Step[] }>();
    for (const [gain, w] of ways)
      for (const m of list) {
        const g = gain + m.gain;
        const cost = w.cost + m.cost;
        const had = next.get(g);
        if (!had || cost < had.cost || (cost === had.cost && w.steps.length + (m.step ? 1 : 0) < had.steps.length)) next.set(g, { cost, steps: m.step ? [...w.steps, m.step] : w.steps });
      }
    ways = next;
  }
  const base = done.reduce((s, x) => s + x.band!.point, 0) + Math.max(0, (opt?.point ?? 0) - 2);
  const gpaWith = (gain: number) => Math.min(5, Math.round(((base + gain / 2) * 100) / n) / 100);
  const best = [...ways].filter(([g]) => gpaWith(g) >= goal).sort((a, c) => a[1].cost - c[1].cost || a[1].steps.length - c[1].steps.length)[0];
  return best ? { kind: "steps", steps: best[1].steps, gpa: gpaWith(best[0]) } : { kind: "no", most: gpaWith(Math.max(...ways.keys())) };
}

/* ---- kept on the device */
export type Boards = { open: Exam } & Partial<Record<Exam, Board>>;
const readRow = (v: unknown): Row | null => {
  const r = (v ?? {}) as Record<string, unknown>;
  if (typeof v !== "object" || !v) return null;
  const full = Number(r.full);
  return { id: Number(r.id) || newId(), slug: str(r.slug, 40), name: str(r.name, 80), full: full > 0 && full <= 1000 ? full : 100, mark: str(r.mark, 8), letter: str(r.letter, 3), ...(r.slot === true ? { slot: true } : {}) };
};
export function readBoard(raw: unknown, exam: Exam): Board | null {
  const b = (raw ?? {}) as Record<string, unknown>;
  const rows = Array.isArray(b.rows) ? b.rows.slice(0, 20).map(readRow).filter((r): r is Row => !!r) : [];
  const opt = readRow(b.opt);
  if (!rows.length || !opt || !(GROUPS as readonly unknown[]).includes(b.group)) return null;
  return { exam, group: b.group as Group, by: b.by === "grade" ? "grade" : "marks", rows, opt, useOpt: b.useOpt !== false, goal: str(b.goal, 5) };
}
/** Also what the calculator of before had kept, once; its own keys are left as they are. */
export function readBoards(get: (key: string) => string | null, lang: "bn" | "en"): Boards {
  const json = (key: string): unknown => {
    try {
      return JSON.parse(get(key) ?? "null");
    } catch {
      return null;
    }
  };
  const now = json(BOARD_KEY) as Boards | null;
  if (now && typeof now === "object") {
    const [ssc, hsc] = [readBoard(now.ssc, "ssc"), readBoard(now.hsc, "hsc")];
    if (ssc || hsc) return { open: now.open === "hsc" ? "hsc" : "ssc", ...(ssc ? { ssc } : {}), ...(hsc ? { hsc } : {}) };
  }
  const rows = json("nd.tools.gpa.rows.v1");
  const filled = Array.isArray(rows) && rows.some((r) => r?.mark || r?.letter);
  const old = filled ? readBoard({ group: "science", by: json("nd.tools.gpa.by.v1"), rows, opt: json("nd.tools.gpa.opt.v1") ?? {}, useOpt: json("nd.tools.gpa.useopt.v1") !== false }, "ssc") : null;
  return { open: "ssc", ssc: old ?? newBoard("ssc", "science", lang) };
}

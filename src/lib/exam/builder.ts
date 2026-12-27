import { COUNT_MIN, paperMinutes, PracticeSetup, WRITTEN_TYPES, type CustomSource } from "./custom-input";

/* The sums of "own practice": how many questions a choice has, and the ready-made choices. Pure, for the browser and the tests. */

/** One group of questions of the bank (lib/exam/custom.ts counts them), named in the reader's language. */
export type BankRow = {
  levelId: string;
  levelSlug: string;
  parentSlug: string | null;
  subjectSlug: string;
  levelName: string;
  subjectId: string;
  subjectName: string;
  chapterId: string | null;
  chapterName: string | null;
  type: string;
  difficulty: string;
  /** Written questions: the most answers of one that AI marks. */
  parts: number;
  n: number;
  unseen: number;
  mistakes: number;
  saved: number;
  board: number;
};

export const isLong = (r: Pick<BankRow, "type">) => (WRITTEN_TYPES as readonly string[]).includes(r.type);
export const countIn = (r: BankRow, source: CustomSource) => (source === "all" ? r.n : r[source]);
export const EMPTY_SETUP: PracticeSetup = PracticeSetup.parse({ count: 10, secondsPerQuestion: 45 });

type Choice = Pick<PracticeSetup, "levelId" | "subjectIds" | "chapterIds" | "types" | "difficulties" | "source">;

/** Rows a choice covers; the question types are for the quick questions only. */
export function rowsFor(rows: BankRow[], s: Choice, long = false): BankRow[] {
  return rows.filter(
    (r) =>
      isLong(r) === long &&
      (!s.levelId || r.levelId === s.levelId) &&
      (!s.subjectIds.length || s.subjectIds.includes(r.subjectId)) &&
      (!s.chapterIds.length || (!!r.chapterId && s.chapterIds.includes(r.chapterId))) &&
      (long || !s.types.length || (s.types as string[]).includes(r.type)) &&
      (!s.difficulties.length || (s.difficulties as string[]).includes(r.difficulty)),
  );
}

export type Tally = {
  /** Questions the choice has. */
  quick: number;
  long: number;
  /** What will really be asked. */
  asked: number;
  written: number;
  /** The most answers AI could mark: each costs credits. */
  answers: number;
  minutes: number;
  timed: boolean;
  enough: boolean;
};

export function tally(rows: BankRow[], s: PracticeSetup): Tally {
  const [q, l] = [rowsFor(rows, s), rowsFor(rows, s, true)];
  const quick = q.reduce((n, r) => n + countIn(r, s.source), 0);
  const long = l.reduce((n, r) => n + countIn(r, s.source), 0);
  const asked = Math.min(s.count, quick);
  const written = s.mode === "exam" ? Math.min(s.written, long) : 0;
  const parts = Math.max(0, ...l.filter((r) => countIn(r, s.source) > 0).map((r) => r.parts));
  const timed = s.mode === "exam" && (s.totalMinutes !== null || s.secondsPerQuestion > 0);
  return { quick, long, asked, written, answers: written * parts, minutes: paperMinutes({ asked, written, secondsPerQuestion: s.secondsPerQuestion, totalMinutes: s.totalMinutes }), timed, enough: s.count ? asked >= COUNT_MIN : written > 0 };
}

export const PRESETS = ["weak", "mistakes", "unseen", "board", "quick", "exam"] as const;
export type PresetKey = (typeof PRESETS)[number];
export type Preset = { key: PresetKey; setup: PracticeSetup; n: number };

/** One-tap sets in the member's own subjects; `weak` are the chapters the coach found weak. */
export function presets(rows: BankRow[], o: { mode: PracticeSetup["mode"]; levelId: string | null; subjectIds: string[]; weak: string[] }): Preset[] {
  const base: PracticeSetup = { ...EMPTY_SETUP, mode: o.mode, levelId: o.levelId, subjectIds: o.subjectIds };
  const setups: Record<PresetKey, PracticeSetup> = {
    // Weak chapters are theirs already, whatever subject is picked now.
    weak: { ...base, levelId: null, subjectIds: [], chapterIds: o.weak.slice(0, 100), count: 20, secondsPerQuestion: 60 },
    mistakes: { ...base, source: "mistakes", count: 20, secondsPerQuestion: 60 },
    unseen: { ...base, source: "unseen", count: 20 },
    board: { ...base, source: "board", count: 25, secondsPerQuestion: 60 },
    quick: { ...base, count: 10, secondsPerQuestion: 0, totalMinutes: 10 },
    exam: { ...base, mode: "exam", count: 30, secondsPerQuestion: 60 },
  };
  return PRESETS.map((key) => ({ key, setup: setups[key], n: key === "weak" && !o.weak.length ? 0 : tally(rows, setups[key]).asked }));
}

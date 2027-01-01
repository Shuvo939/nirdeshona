/*
 * The study plan of a course, reckoned in the browser from what it already knows of the learner (summary.ts): what to do today, which
 * mistakes are due, which questions of the paper cost the most marks, and the way to the day of the exam. No query, no AI, nothing of
 * any lesson or set: names, numbers and addresses only.
 */
type Mark = { s: number; t: number; at: string };
export type PlanRow = { done: boolean; last: number; total: number; history: Mark[] };
export type PlanRows = Record<string, PlanRow | undefined>;
/** A question of the paper. `sets`: its practice sets as [address, the key its result is kept under], in order. */
export type PlanItem = { id: string; name: string; unit: number; worth: number; minutes: number; /** Written work: its result counts checks, not marks. */ write?: true; sets: [slug: string, key: string][] };
export type PlanLesson = { key: string; title: string; minutes: number; href: string };
export type PlanUnit = { n: number; title: string; worth: number; lessons: PlanLesson[] };
/** A result of the level check: right and asked, unit by unit. */
export type Level = { at: string; by: Record<string, [right: number, asked: number]> };

const DAY = 86400_000;
/** The day in Bangladesh, as a number of days. */
const dayOf = (at: number) => Math.floor((at + 6 * 3600_000) / DAY);

/* ---- mistakes ---- */

/** Days until a mistake is asked again: after a wrong answer, after it was all right once, twice. After the third time it is out. */
export const AGAIN = [1, 3, 7] as const;
export type Mistake = { key: string; /** All right so many times in a row since. */ streak: number; last: Mark; /** Days from now; 0 or less: today. */ inDays: number };

/** Everything that was ever wrong and hasn't yet been all right three times, each on its own day; the longest waiting first. */
export function mistakesOf(rows: PlanRows, now: number): Mistake[] {
  const out: Mistake[] = [];
  for (const [key, r] of Object.entries(rows)) {
    const h = r?.history.filter((x) => x.t > 0) ?? [];
    if (!h.length || h.every((x) => x.s >= x.t)) continue;
    // Right twice in one evening is one time: only days count.
    const days = new Set<number>();
    for (let i = h.length - 1; i >= 0 && h[i].s >= h[i].t; i--) days.add(dayOf(Date.parse(h[i].at)));
    if (days.size >= AGAIN.length) continue;
    const last = h[h.length - 1];
    out.push({ key, streak: days.size, last, inDays: dayOf(Date.parse(last.at)) + AGAIN[days.size] - dayOf(now) });
  }
  return out.sort((a, b) => a.inDays - b.inDays || a.last.s / a.last.t - b.last.s / b.last.t);
}

/* ---- how good at which question ---- */

export type Paper = { at: string; items: Record<string, { score: number; marks: number }> };
export type Standing = {
  item: PlanItem;
  /** Share got right (0 to 1); null: nothing known. */
  rate: number | null;
  /** Where that comes from: sets and papers of the question itself, or only the level check. */
  from: "work" | "level" | null;
  /** Right and asked in the level check, when that is all there is. */
  seen?: [number, number];
  /** Sets and papers it rests on. */
  tries: number;
  /** Marks in the exam as they stand, with how far off that may be; null: too little to say. */
  marks: { mid: number; off: number } | null;
};
/** Sets (or papers) of a question before its marks are foretold. */
export const ENOUGH = 3;
const LATEST = 5;

export function standings(items: PlanItem[], rows: PlanRows, papers: Paper[], level: Level | null): Standing[] {
  return items.map((item) => {
    const works: { at: string; s: number; t: number }[] = [];
    if (!item.write)
      for (const [, key] of item.sets) {
        const r = rows[key];
        const last = r?.history[r.history.length - 1];
        if (r && r.total > 0 && last) works.push({ at: last.at, s: r.last, t: r.total });
      }
    for (const p of papers) {
      const m = p.items[item.id];
      if (m && m.marks > 0) works.push({ at: p.at, s: m.score, t: m.marks });
    }
    works.sort((a, b) => b.at.localeCompare(a.at));
    const latest = works.slice(0, LATEST);
    const got = latest.reduce((n, w) => n + w.s, 0);
    const of = latest.reduce((n, w) => n + w.t, 0);
    if (!of) {
      const l = level?.by[String(item.unit)];
      // Two or three questions are a hint, not a share: none right of two is not "knows nothing".
      return { item, rate: l && l[1] ? (l[0] + 1) / (l[1] + 2) : null, from: l && l[1] ? "level" : null, ...(l && l[1] ? { seen: l } : {}), tries: 0, marks: null };
    }
    const rate = got / of;
    // One more right and one more wrong than there were: five out of five is not a promise of full marks.
    const p = (got + 1) / (of + 2);
    const marks = latest.length >= ENOUGH ? { mid: p * item.worth, off: 1.3 * Math.sqrt((p * (1 - p)) / of) * item.worth } : null;
    return { item, rate, from: "work", tries: works.length, marks };
  });
}

/** Marks if the exam were today, of the questions there is enough to say about; null while those are less than half the paper. */
export function expected(list: Standing[]): { low: number; high: number; of: number; paper: number; missing: Standing[] } | null {
  const paper = list.reduce((n, x) => n + x.item.worth, 0);
  const known = list.filter((x) => x.marks);
  const of = known.reduce((n, x) => n + x.item.worth, 0);
  if (!paper || of * 2 < paper) return null;
  const mid = known.reduce((n, x) => n + x.marks!.mid, 0);
  const off = Math.sqrt(known.reduce((n, x) => n + x.marks!.off ** 2, 0));
  return { low: Math.max(0, Math.floor(mid - off)), high: Math.min(of, Math.ceil(mid + off)), of, paper, missing: list.filter((x) => !x.marks) };
}

export type Gain = Standing & { lost: number; minutes: number };
/** Where an hour brings the most marks: marks now lost against the lessons of it still to do and two sets. */
export function gains(list: Standing[], units: PlanUnit[], rows: PlanRows): Gain[] {
  return list
    .filter((x) => x.rate !== null && x.item.worth > 0)
    .map((x) => {
      const left = units.find((u) => u.n === x.item.unit)?.lessons.filter((l) => !rows[l.key]?.done).reduce((n, l) => n + l.minutes, 0) ?? 0;
      return { ...x, lost: (1 - x.rate!) * x.item.worth, minutes: left + 2 * x.item.minutes };
    })
    .filter((x) => x.lost >= 1)
    .sort((a, b) => b.lost / b.minutes - a.lost / a.minutes);
}

/* ---- the way to the exam ---- */

export type Phase = "learn" | "practise" | "model";
export type Week = { from: number; to: number; phase: Phase; units: number[] };
export type Route = {
  days: number;
  /** Days of each phase. */
  parts: Record<Phase, number>;
  weeks: Week[];
  /** Minutes a day the lessons need to be done in time; more than the learner has: say so. */
  needs: number;
  fits: boolean;
  /** Units there is no time for (the ones that bring the fewest marks for their minutes). */
  over: number[];
};
/** The last days are for model tests, those before them for practice. Counted back from the exam, so that the plan doesn't move as the days go by. */
export const MODEL_DAYS = 7;
export const PRACTISE_DAYS = 14;
export const phaseAt = (daysLeft: number): Phase => (daysLeft > MODEL_DAYS + PRACTISE_DAYS ? "learn" : daysLeft > MODEL_DAYS ? "practise" : "model");
/** Of a day's time, what goes into new lessons; the rest is old mistakes and weak questions. */
export const LESSON_SHARE: Record<Phase, number> = { learn: 0.65, practise: 0.3, model: 0 };

/** In which order the units are learnt: as in the book, unless there isn't time for all; then what brings the most marks for its minutes goes first. */
export function inOrder(units: PlanUnit[], rows: PlanRows, tight: boolean): { unit: PlanUnit; left: number }[] {
  const open = units.map((unit) => ({ unit, left: unit.lessons.filter((l) => !rows[l.key]?.done).reduce((n, l) => n + l.minutes, 0) })).filter((x) => x.left > 0);
  // Units without marks of their own (the base) keep their place in front only when there is time.
  return tight ? [...open].sort((a, b) => b.unit.worth / b.left - a.unit.worth / a.left || a.unit.n - b.unit.n) : open;
}

export function routeOf(units: PlanUnit[], rows: PlanRows, days: number, minutes: number): Route | null {
  if (days < 1) return null;
  const total = inOrder(units, rows, false).reduce((n, x) => n + x.left, 0);
  const model = Math.min(days, MODEL_DAYS);
  const practise = Math.min(days - model, PRACTISE_DAYS);
  const learn = days - model - practise;
  const shares = learn * LESSON_SHARE.learn + practise * LESSON_SHARE.practise;
  const fits = total <= shares * minutes;
  const needs = total && shares ? Math.ceil(total / shares / 5) * 5 : 0;
  const queue = inOrder(units, rows, !fits).map((x) => ({ n: x.unit.n, left: x.left }));
  // Time to spare: the lessons are spread over the whole learning phase, not crammed into its first weeks.
  const calm = learn > 0 && total <= learn * LESSON_SHARE.learn * minutes;
  const speed: Record<Phase, number> = { learn: calm ? total / learn : LESSON_SHARE.learn * minutes, practise: LESSON_SHARE.practise * minutes, model: 0 };
  const weeks: Week[] = [];
  for (let from = 1; from <= days; ) {
    const phase = phaseAt(days - from + 1);
    const to = Math.min(from + 6, phase === "learn" ? learn : phase === "practise" ? learn + practise : days);
    const week: Week = { from, to, phase, units: [] };
    let room = (to - from + 1) * speed[phase];
    while (room > 0.5 && queue.length) {
      const q = queue[0];
      week.units.push(q.n);
      const took = Math.min(q.left, room);
      q.left -= took;
      room -= took;
      if (q.left <= 0.5) queue.shift();
    }
    weeks.push(week);
    from = to + 1;
  }
  return { days, parts: { learn, practise, model }, weeks, needs, fits, over: queue.map((q) => q.n) };
}

/* ---- today ---- */

export type Task = { kind: "lesson" | "weak" | "mistake" | "words" | "model"; key: string; title: string; href: string; minutes: number };
export type PlanFacts = {
  units: PlanUnit[];
  items: PlanItem[];
  rows: PlanRows;
  papers: Paper[];
  level: Level | null;
  /** Where a set opens, where a model test is chosen, and the words of the day (when the course has a lab for them). */
  at: { set: (slug: string) => string; models: string | null; words: { href: string; title: string } | null };
  names: { set: (item: string) => string; model: string };
  /** Something that isn't open to this learner isn't put on their list. */
  locked: (key: string, place: number | null) => boolean;
};
const WORD_MINUTES = 4;
const MISTAKE_MINUTES = 6;

/** The set of a question to do now: one not done yet, otherwise the one done longest ago. */
export function setToDo(item: PlanItem, rows: PlanRows, locked: PlanFacts["locked"], not: Set<string>): [string, string] | null {
  const open = item.sets.filter(([, key], i) => !locked(key, i + 1) && !not.has(key));
  const at = (k: string) => rows[k]?.history.at(-1)?.at ?? "";
  return open.find(([, key]) => !rows[key]) ?? [...open].sort((a, b) => at(a[1]).localeCompare(at(b[1])))[0] ?? null;
}

/**
 * A day's work that fits the minutes: one old mistake, something weak, a new lesson, five words. With little time the day's number decides
 * what comes this time, so that over two days everything has its turn. Near the exam: sets and model tests instead of new lessons.
 * `turn`: two papers on one day get a different one each, so that one brings the lesson and the other the old mistakes.
 */
export function todayOf(f: PlanFacts, minutes: number, days: number | null, now: number, turn = 0): Task[] {
  const day = dayOf(now) + turn;
  const route = days !== null && days > 0 ? routeOf(f.units, f.rows, days, minutes) : null;
  const phase: Phase = days !== null && days >= 0 ? phaseAt(days) : "learn";
  const taken = new Set<string>();
  const lessons = new Map(f.units.flatMap((u) => u.lessons.map((l) => [l.key, l] as const)));
  const sets = new Map(f.items.flatMap((i) => i.sets.map(([slug, key], n) => [key, { item: i, slug, n: n + 1 }] as const)));

  const mistake = (): Task | null => {
    for (const m of mistakesOf(f.rows, now)) {
      if (m.inDays > 0) break;
      const s = sets.get(m.key);
      const l = lessons.get(m.key);
      if (taken.has(m.key) || (!s && !l) || f.locked(m.key, s?.n ?? null)) continue;
      return { kind: "mistake", key: m.key, title: s ? f.names.set(s.item.name) : l!.title, href: s ? f.at.set(s.slug) : `${l!.href}#do-check`, minutes: s ? Math.min(s.item.minutes, 10) : MISTAKE_MINUTES };
    }
    return null;
  };
  const weak = (): Task | null => {
    const known = gains(standings(f.items, f.rows, f.papers, f.level), f.units, f.rows);
    // While practising, a question never tried counts as the weakest: the paper has all of them.
    const fresh = phase === "learn" ? [] : f.items.filter((i) => i.worth > 0 && i.sets.every(([, k]) => !f.rows[k])).sort((a, b) => b.worth - a.worth);
    const pick = [...known.slice(0, 4).map((x) => x.item), ...fresh];
    // Not the same question day after day while there are others nearly as weak.
    const turn = pick.length ? [...pick.slice(day % Math.min(3, pick.length)), ...pick] : [];
    for (const item of turn) {
      const s = setToDo(item, f.rows, f.locked, taken);
      if (s) return { kind: "weak", key: s[1], title: f.names.set(item.name), href: f.at.set(s[0]), minutes: item.minutes };
    }
    return null;
  };
  const lesson = (): Task | null => {
    for (const { unit } of inOrder(f.units, f.rows, !!route && !route.fits)) for (const l of unit.lessons) if (!f.rows[l.key]?.done && !taken.has(l.key) && !f.locked(l.key, null)) return { kind: "lesson", key: l.key, title: l.title, href: l.href, minutes: l.minutes };
    return null;
  };
  const words = (): Task | null => (f.at.words && !taken.has("words") ? { kind: "words", key: "words", title: f.at.words.title, href: f.at.words.href, minutes: WORD_MINUTES } : null);
  const model = (): Task | null => (f.at.models && !taken.has("model") ? { kind: "model", key: "model", title: f.names.model, href: f.at.models, minutes: 180 } : null);

  const out: Task[] = [];
  let left = minutes;
  const add = (t: Task | null, must = false) => {
    if (!t || taken.has(t.key) || (!must && t.minutes > left)) return false;
    taken.add(t.key);
    out.push(t);
    left -= t.minutes;
    return true;
  };
  // A whole model test every third day of the last stretch, whatever the day's minutes: that day it is all there is, besides a mistake.
  if (phase === "model" && day % 3 === 0 && add(model(), true)) return (add(mistake(), true), out);
  const learning = phase === "learn" || (phase === "practise" && !!lesson());
  const turns = phase === "learn" && day % 2 === 0 ? [lesson, weak] : learning ? [weak, lesson] : [weak, weak];
  const first = turns[0]() ?? turns[1]() ?? lesson();
  // A short day has room for a lesson or for old mistakes, not for both.
  if (minutes >= 30 || first?.kind !== "lesson") add(mistake(), true);
  // The old mistake can be the weakest set itself: then the next one.
  if (!add(first, true)) add(turns[0]() ?? turns[1](), true);
  add(words());
  add(turns[1]());
  for (let i = 0; i < 6 && left >= 8; i++) if (!add(phase === "learn" ? (i % 2 ? weak() : lesson()) : weak()) && !add(mistake()) && !add(weak())) break;
  return out;
}

/** Has this been done today? Words and model tests can't be known from the results: the learner ticks those. */
export function doneToday(t: Task, rows: PlanRows, now: number): boolean {
  const r = rows[t.key];
  if (!r) return false;
  if (t.kind === "lesson") return r.done;
  const last = r.history.at(-1);
  return !!last && dayOf(Date.parse(last.at)) === dayOf(now);
}

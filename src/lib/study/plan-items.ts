/*
 * What is in a study routine (pure; tested): weekly sessions and one-off tasks as one list for a
 * day, what each opens, the routine built from the exam date, free time and weak chapters, its
 * comparison with the present one, and where missed sessions can go. No AI in any of it.
 */

import { addDays, DAY_MINUTES, MAX_SESSIONS, WEEK_ORDER } from "./planner-rules";

export const ACTIVITIES = ["read", "practice", "review", "lesson", "exam"] as const;
export type Activity = (typeof ACTIVITIES)[number];

export type Work = { activity: Activity; subjectId: string | null; chapterId: string | null; courseId: string | null; /** Of `courseId`, for the link. */ courseSlug?: string | null };
export const NO_WORK: Work = { activity: "read", subjectId: null, chapterId: null, courseId: null };

export type Session = Work & { id: string; weekday: number; startMin: number; minutes: number; subject: string; note: string | null; /** The first day it counts on. */ since: string };
export type Task = Work & { id: string; day: string | null; startMin: number | null; minutes: number; title: string; note: string | null; source: "self" | "coach" | "moved"; done: boolean; auto: boolean; movedFrom: string | null };
export type Check = { id: string; day: string; auto: boolean };
/** A tick of a session that is in the routine no more: past days keep showing what was done. */
export type Past = { id: string; day: string; title: string; startMin: number; minutes: number };

export type PlanItem = Work & { key: string; id: string; kind: "session" | "task" | "past"; day: string; startMin: number | null; minutes: number; title: string; note: string | null; done: boolean; auto: boolean };

export type Board = { sessions: Session[]; tasks: Task[]; checks: Check[]; past: Past[] };

const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

/** Everything planned for one day, earliest first; tasks without a time come last. */
export function itemsOn(b: Board, day: string): PlanItem[] {
  const wd = weekdayOf(day);
  const ticks = new Map(b.checks.filter((c) => c.day === day).map((c) => [c.id, c.auto]));
  const out: PlanItem[] = [];
  for (const s of b.sessions) {
    // A day before the session was added never "missed" it, unless it was ticked.
    if (s.weekday !== wd || (s.since > day && !ticks.has(s.id))) continue;
    out.push({ ...work(s), key: `${s.id}|${day}`, id: s.id, kind: "session", day, startMin: s.startMin, minutes: s.minutes, title: s.subject, note: s.note, done: ticks.has(s.id), auto: ticks.get(s.id) ?? false });
  }
  for (const t of b.tasks) if (t.day === day) out.push({ ...work(t), key: t.id, id: t.id, kind: "task", day, startMin: t.startMin, minutes: t.minutes, title: t.title, note: t.note, done: t.done, auto: t.auto });
  for (const p of b.past) if (p.day === day) out.push({ ...NO_WORK, key: `${p.id}|${day}`, id: p.id, kind: "past", day, startMin: p.startMin, minutes: p.minutes, title: p.title, note: null, done: true, auto: false });
  return out.sort((x, y) => (x.startMin ?? DAY_MINUTES) - (y.startMin ?? DAY_MINUTES) || x.title.localeCompare(y.title));
}
const work = (w: Work): Work => ({ activity: w.activity, subjectId: w.subjectId, chapterId: w.chapterId, courseId: w.courseId, courseSlug: w.courseSlug ?? null });

/** Where "Start" leads (without the language); null: nothing on the site to open. */
export function startPath(w: Work): string | null {
  switch (w.activity) {
    case "practice":
      return `/exams/practice${w.subjectId ? `?subject=${w.subjectId}${w.chapterId ? `&chapter=${w.chapterId}` : ""}` : ""}`;
    case "review":
      return "/dashboard/review";
    case "exam":
      return "/exams";
    case "lesson":
      return w.courseSlug ? `/courses/${w.courseSlug}` : "/dashboard/courses";
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ work done elsewhere on the site */

/** What a day's work looks like in the member's own rows. */
export type Evidence = {
  day: string;
  answers: { subjectId: string | null; chapterIds: string[]; n: number }[];
  reviews: number;
  lessons: string[];
  exams: number;
};
export const ENOUGH_ANSWERS = 5;

/** Has this been done, going by what they did on the site that day? */
export function provedBy(item: PlanItem, e: Evidence): boolean {
  switch (item.activity) {
    case "practice":
      return e.answers.filter((a) => (item.chapterId ? a.chapterIds.includes(item.chapterId) : !item.subjectId || a.subjectId === item.subjectId)).reduce((n, a) => n + a.n, 0) >= ENOUGH_ANSWERS;
    case "review":
      return e.reviews >= ENOUGH_ANSWERS;
    case "lesson":
      return item.courseId ? e.lessons.includes(item.courseId) : e.lessons.length > 0;
    case "exam":
      return e.exams > 0;
    default:
      return false;
  }
}

/* ------------------------------------------------------------------ building a routine */

export type RoutineDay = { weekday: number; startMin: number; minutes: number };
export type RoutineSubject = { name: string; subjectId: string | null };
export type WeakTopic = { subjectId: string; chapterId: string | null; name: string; pct: number };
export type RoutineSetup = { subjects: RoutineSubject[]; days: RoutineDay[]; session: number; breakMin: number };
export type NewSession = Work & { weekday: number; startMin: number; minutes: number; subject: string; note: string | null };

type Words = { practice: string; read: string; review: string; exam: string };

/**
 * A week from the subjects, the free time of each day, the weak chapters and the days left.
 * Subjects share the time; one with weak chapters gets half as much again, and its sessions go to
 * those chapters by turns. A tenth of the week is revision (a fifth in the last month), and in the
 * last two months there is a mock exam. The same subject never comes twice in a row if it can be helped.
 */
export function buildWeek(o: RoutineSetup & { weak: WeakTopic[]; daysLeft: number | null; words: Words }): NewSession[] {
  const subjects = o.subjects.filter((s) => s.name.trim());
  const slots: { weekday: number; startMin: number }[] = [];
  for (const wd of WEEK_ORDER) {
    const d = o.days.find((x) => x.weekday === wd);
    if (!d) continue;
    for (let at = d.startMin; at + o.session <= Math.min(d.startMin + d.minutes, DAY_MINUTES); at += o.session + o.breakMin) slots.push({ weekday: wd, startMin: at });
  }
  if (!subjects.length || !slots.length) return [];
  slots.length = Math.min(slots.length, MAX_SESSIONS);

  const soon = o.daysLeft !== null && o.daysLeft >= 0;
  const total = slots.length;
  const spare = Math.max(0, total - subjects.length);
  const review = total >= 5 ? Math.min(spare, Math.max(1, Math.round(total * (soon && o.daysLeft! <= 30 ? 0.2 : 0.1)))) : 0;
  const exam = soon && total >= 6 ? Math.min(spare - review, o.daysLeft! <= 30 ? 2 : o.daysLeft! <= 60 ? 1 : 0) : 0;

  // Revision closes the day, spread over the week; the mock exam opens the last day (Friday first).
  const last = lastOfDays(slots);
  const special = new Map<number, "review" | "exam">();
  const firsts = slots.map((s, i) => (i === 0 || slots[i - 1].weekday !== s.weekday ? i : -1)).filter((i) => i >= 0).reverse();
  for (const i of firsts.slice(0, exam)) special.set(i, "exam");
  const ends = last.filter((i) => !special.has(i));
  for (let k = 0; k < review && k < ends.length; k++) special.set(ends[Math.floor((k * ends.length) / Math.min(review, ends.length))], "review");

  const open = total - special.size;
  const left = share(subjects.map((s) => (s.subjectId && o.weak.some((w) => w.subjectId === s.subjectId) ? 1.5 : 1)), open);
  const turn = subjects.map(() => 0);
  let before = -1;
  return slots.map((slot, i): NewSession => {
    const at = { ...slot, minutes: o.session, note: null };
    const sp = special.get(i);
    if (sp) return { ...at, ...NO_WORK, activity: sp, subject: o.words[sp] };
    // The one with most left, but not the one just before.
    let k = -1;
    for (let j = 0; j < subjects.length; j++) if (left[j] > 0 && j !== before && (k < 0 || left[j] > left[k])) k = j;
    if (k < 0) k = left.findIndex((n) => n > 0);
    left[k]--;
    before = k;
    const s = subjects[k];
    const mine = s.subjectId ? o.weak.filter((w) => w.subjectId === s.subjectId) : [];
    const n = turn[k]++;
    // Weak chapters by turns, first read, then practised; then the subject as a whole.
    if (mine.length) {
      const w = mine[Math.floor(n / 2) % mine.length];
      const practice = n % 2 === 1;
      return { ...at, activity: practice ? "practice" : "read", subjectId: s.subjectId, chapterId: w.chapterId, courseId: null, subject: s.name.trim(), note: `${w.name}: ${practice ? o.words.practice : o.words.read}`.slice(0, 200) };
    }
    return { ...at, activity: s.subjectId && n % 3 === 2 ? "practice" : "read", subjectId: s.subjectId, chapterId: null, courseId: null, subject: s.name.trim() };
  });
}

function lastOfDays(slots: { weekday: number }[]): number[] {
  return slots.map((s, i) => (i === slots.length - 1 || slots[i + 1].weekday !== s.weekday ? i : -1)).filter((i) => i >= 0);
}

/** `n` places over the weights: everyone at least one while there are enough, the rest by largest remainder. */
export function share(weights: number[], n: number): number[] {
  const base = weights.map((_, i): number => (i < n ? 1 : 0));
  const rest = n - base.reduce((a, b) => a + b, 0);
  if (rest <= 0) return base;
  const sum = weights.reduce((a, b) => a + b, 0);
  // What each should have in all, less the one it already has.
  const want = weights.map((w) => Math.max(0, (w / sum) * n - 1));
  const all = want.reduce((a, b) => a + b, 0) || 1;
  const exact = want.map((w) => (w / all) * rest);
  const out = exact.map(Math.floor);
  const order = exact.map((e, i) => [e - Math.floor(e), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0, over = rest - out.reduce((a, b) => a + b, 0); k < over; k++) out[order[k % order.length][1]]++;
  return out.map((x, i) => x + base[i]);
}

export type Compared = { name: string; before: number; after: number }[];
/** Minutes a week by subject, before and after; the biggest first. */
export function compareWeeks(before: { subject: string; minutes: number }[], after: { subject: string; minutes: number }[]): Compared {
  const m = new Map<string, { name: string; before: number; after: number }>();
  const add = (list: { subject: string; minutes: number }[], side: "before" | "after") => {
    for (const s of list) {
      const key = s.subject.trim().toLowerCase();
      const row = m.get(key) ?? { name: s.subject.trim(), before: 0, after: 0 };
      row[side] += s.minutes;
      m.set(key, row);
    }
  };
  add(before, "before");
  add(after, "after");
  return [...m.values()].sort((a, b) => b.after - a.after || b.before - a.before);
}

/* ------------------------------------------------------------------ missed sessions */

export type Missed = PlanItem;
/** What was planned in the last seven days, isn't done, and wasn't looked at or moved yet. */
export function missedItems(b: Board, today: string, seenUntil: string | null): Missed[] {
  const moved = new Set(b.tasks.map((t) => t.movedFrom).filter(Boolean));
  const out: Missed[] = [];
  for (let k = 7; k >= 1; k--) {
    const day = addDays(today, -k);
    if (seenUntil && day <= seenUntil) continue;
    out.push(...itemsOn(b, day).filter((i) => !i.done && !moved.has(`${i.id}|${i.day}`)));
  }
  return out;
}

export type Placed = { item: Missed; day: string; startMin: number };
const LATEST = 23 * 60;
const EARLIEST = 6 * 60;

/** A place for each missed one in the coming days: after that day's last session, one a day, two when there are many. */
export function rearrange(missed: Missed[], b: Board, today: string, nowMin: number): Placed[] {
  const out: Placed[] = [];
  // The same session missed twice needs doing once.
  const seen = new Set<string>();
  const list = missed.filter((m) => !seen.has(m.id) && !!seen.add(m.id)).slice(0, 10);
  const perDay = list.length > 6 ? 2 : 1;
  const used = new Map<string, number>();
  const ends = new Map<string, number>();
  for (const item of list) {
    for (let k = 0; k < 7; k++) {
      const day = addDays(today, k);
      if ((used.get(day) ?? 0) >= perDay) continue;
      const planned = itemsOn(b, day);
      const end = ends.get(day) ?? Math.max(0, ...planned.map((i) => (i.startMin === null ? 0 : i.startMin + i.minutes)));
      const usual = item.startMin ?? 18 * 60;
      const clash = (at: number) => planned.some((i) => i.startMin !== null && at < i.startMin + i.minutes && i.startMin < at + item.minutes) || (ends.has(day) && at < ends.get(day)!);
      let at = !clash(usual) ? usual : end + 10;
      if (k === 0 && at < nowMin + 10) at = Math.ceil(Math.max(end + 10, nowMin + 10) / 5) * 5;
      at = Math.max(EARLIEST, at);
      if (at + item.minutes > LATEST) continue;
      used.set(day, (used.get(day) ?? 0) + 1);
      ends.set(day, Math.max(end, at + item.minutes + 10));
      out.push({ item, day, startMin: at });
      break;
    }
  }
  return out;
}

/** The first free place of a day for something of `minutes`: after what is there, not before `from`. */
export function freePlace(b: Board, day: string, minutes: number, from: number): number | null {
  let at = Math.max(EARLIEST, from);
  for (const i of itemsOn(b, day)) {
    if (i.startMin === null) continue;
    if (at + minutes <= i.startMin) break;
    at = Math.max(at, i.startMin + i.minutes + 10);
  }
  at = Math.ceil(at / 5) * 5;
  return at + minutes <= LATEST ? at : null;
}

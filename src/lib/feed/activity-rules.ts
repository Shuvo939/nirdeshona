import type { PracticeQuestion } from "@/lib/exam/practice";

/*
 * Things to do, mixed into the community feed between people's posts: go on where you left off,
 * a question to answer right there, a live or practice exam, groups to join, a course, the week so
 * far. Pure rules (what comes, in which order, which question): lib/feed/activity.ts loads the
 * data, components/feed/activity-card.tsx draws the cards.
 *
 * Everything is picked from the site's own records of the member (class, group, subjects, results);
 * nothing is asked and nothing leaves the site.
 */

export const ACTIVITY_KINDS = ["class", "continue", "question", "exam", "live", "groups", "course", "quote", "week"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];
/** Kinds a reader can ask to see less of (the rest are their own unfinished work or a one-time ask). */
export const TUNABLE_KINDS = ["question", "exam", "live", "groups", "course", "quote", "week"] as const;

/** Why a card is here, in the reader's own terms ("open": for anyone, so nothing is said). */
export type ActivityWhy = { code: "weak" | "class" | "popular" | "open"; name?: string | null };

export type ExamInfo = { slug: string; title: string; locale: string; subject: string | null; level: string | null; minutes: number; questions: number; attempts: number; startsAt: string | null; endsAt: string | null };
export type GroupInfo = { id: string; slug: string; name: string; members: number; posts: number; image: string | null };
export type CourseInfo = { path: string; slug: string; title: string; subtitle: string | null; coverKey: string | null; category: string | null; lessons: number; access: string; locale: string };

export type QuoteInfo = { id: string; no: number; text: string; author: string; authorSlug: string | null; source: string | null; categorySlug: string | null; locale: string; quiet: boolean };

export type Activity =
  | { kind: "class" }
  | { kind: "continue"; attempt: { id: string; title: string; expiresAt: string } | null; course: { path: string; title: string; pct: number } | null; due: number }
  | { kind: "question"; q: PracticeQuestion; subject: string | null; why: ActivityWhy }
  | { kind: "exam"; exam: ExamInfo; why: ActivityWhy }
  | { kind: "live"; exam: ExamInfo; why: ActivityWhy }
  | { kind: "groups"; groups: GroupInfo[]; why: ActivityWhy }
  | { kind: "course"; course: CourseInfo; why: ActivityWhy }
  | { kind: "quote"; quote: QuoteInfo }
  | { kind: "week"; answered: number; pct: number | null; days: { day: string; n: number }[] };

/** An entry of the plan: what to show, before its question, exam … is loaded. */
export type Slot = { kind: ActivityKind; n: number };

/** What there is to show. */
export type Stock = { ask: boolean; going: boolean; questions: number; exams: number; lives: number; groups: number; courses: number; quotes: number; week: boolean; off?: readonly string[] };

/** Cards on the first page of ten posts, and on every later one. */
export const FIRST_PAGE = 5;
export const LATER_PAGE = 3;
const MAX_CARDS = 24;

/**
 * The order of the cards through the whole feed. Unfinished work first; then something to do and
 * something to join take turns, so no kind comes twice in a row while another is left.
 */
export function planCards(s: Stock): Slot[] {
  const off = new Set(s.off ?? []);
  const left: Record<ActivityKind, number> = {
    class: s.ask ? 1 : 0,
    continue: s.going ? 1 : 0,
    question: off.has("question") ? 0 : s.questions,
    exam: off.has("exam") ? 0 : s.exams,
    live: off.has("live") ? 0 : s.lives,
    groups: off.has("groups") || !s.groups ? 0 : 1,
    course: off.has("course") ? 0 : s.courses,
    quote: off.has("quote") ? 0 : s.quotes,
    week: s.week && !off.has("week") ? 1 : 0,
  };
  const used: Partial<Record<ActivityKind, number>> = {};
  const out: Slot[] = [];
  const take = (k: ActivityKind) => {
    if (left[k] <= 0) return false;
    left[k] -= 1;
    out.push({ kind: k, n: used[k] ?? 0 });
    used[k] = (used[k] ?? 0) + 1;
    return true;
  };
  take("continue");
  take("class");
  take("live");
  const turn: ActivityKind[] = ["question", "exam", "groups", "question", "quote", "course", "week", "question", "live"];
  for (let i = 0; out.length < MAX_CARDS; i++) {
    const k = turn[i % turn.length];
    const last = out[out.length - 1]?.kind;
    if (k !== last) take(k);
    if (i % turn.length === turn.length - 1 && !turn.some((x) => left[x] > 0 && x !== out[out.length - 1]?.kind)) break;
  }
  return out;
}

/** The cards of one page (0 = the first). */
export function slotsOfPage(plan: Slot[], page: number): Slot[] {
  const from = page === 0 ? 0 : FIRST_PAGE + (page - 1) * LATER_PAGE;
  return plan.slice(from, from + (page === 0 ? FIRST_PAGE : LATER_PAGE));
}

/** Cards between the posts, evenly: never two together, and the page always opens with a post. */
export function weave<P, A>(posts: P[], cards: A[]): (P | A)[] {
  if (!cards.length) return posts;
  if (!posts.length) return [...cards];
  const every = Math.max(1, Math.floor(posts.length / cards.length));
  const out: (P | A)[] = [];
  let c = 0;
  posts.forEach((p, i) => {
    out.push(p);
    if (c < cards.length && i % every === 0) out.push(cards[c++]);
  });
  return out;
}

/** One question of the pool: id, subject slug, chapter. */
export type PoolRow = [id: string, subject: string | null, chapter: string | null];
/** Results in one subject and chapter. */
export type Result = { subject: string; chapter: string | null; n: number; pct: number };

const WEAK = 0.6;
const ENOUGH = 4;

/** Weak spots: chapters (or whole subjects) answered often enough and mostly wrong. */
export function weakSpots(results: Result[]): { subjects: Set<string>; chapters: Set<string> } {
  const chapters = new Set(results.filter((r) => r.chapter && r.n >= ENOUGH && r.pct < WEAK).map((r) => r.chapter!));
  const by = new Map<string, { n: number; got: number }>();
  for (const r of results) {
    const x = by.get(r.subject) ?? { n: 0, got: 0 };
    by.set(r.subject, { n: x.n + r.n, got: x.got + r.n * r.pct });
  }
  return { subjects: new Set([...by].filter(([, x]) => x.n >= ENOUGH && x.got / x.n < WEAK).map(([k]) => k)), chapters };
}

/**
 * Which questions to ask, best first: a weak chapter, then a weak subject, then what they study;
 * already answered ones last. Subjects take turns so a feed isn't ten physics questions.
 * `unit` gives a stable 0..1 for a string (the feed's seed is part of it), so paging stays in step.
 */
export function pickPool(pool: PoolRow[], o: { takes: (subject: string | null) => boolean; results: Result[]; interest?: Record<string, number>; seen: Set<string>; unit: (id: string) => number; limit: number }): { id: string; weak: boolean }[] {
  const weak = weakSpots(o.results);
  const top = Math.max(1, ...Object.values(o.interest ?? {}));
  const scored = pool
    .filter(([, s]) => o.takes(s))
    .map(([id, s, ch]) => {
      const isWeak = !!(ch && weak.chapters.has(ch)) || !!(s && weak.subjects.has(s));
      const like = s ? Math.max(0, o.interest?.[s] ?? 0) / top : 0;
      const w = (ch && weak.chapters.has(ch) ? 1.2 : 0) + (s && weak.subjects.has(s) ? 0.7 : 0) + 0.6 * like - (o.seen.has(id) ? 3 : 0);
      return { id, s, weak: isWeak, score: w + o.unit(id) };
    })
    .sort((a, b) => b.score - a.score);
  const out: typeof scored = [];
  const count = new Map<string | null, number>();
  // Each time a subject is asked, its next question steps back a little.
  while (out.length < o.limit && scored.length) {
    let best = 0;
    let bs = -Infinity;
    for (let i = 0; i < Math.min(scored.length, 200); i++) {
      const v = scored[i].score - 0.5 * (count.get(scored[i].s) ?? 0);
      if (v > bs) [best, bs] = [i, v];
    }
    const [x] = scored.splice(best, 1);
    count.set(x.s, (count.get(x.s) ?? 0) + 1);
    out.push(x);
  }
  return out.map(({ id, weak: w }) => ({ id, weak: w }));
}

/** Study as feed topics ("sub:physics"): what they answered lately counts, a weak subject a little more. */
export function studyTopics(results: Result[], courseSubjects: string[] = []): Record<string, number> {
  const out: Record<string, number> = {};
  const weak = weakSpots(results);
  const n = new Map<string, number>();
  for (const r of results) n.set(r.subject, (n.get(r.subject) ?? 0) + r.n);
  for (const [s, c] of n) out[`sub:${s.replace(/\d+$/, "")}`] = Math.min(4, Math.log1p(c)) + (weak.subjects.has(s) ? 1 : 0);
  for (const s of courseSubjects) {
    const k = `sub:${s.replace(/\d+$/, "")}`;
    out[k] = (out[k] ?? 0) + 2;
  }
  return out;
}

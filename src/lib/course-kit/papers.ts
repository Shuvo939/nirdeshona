import "server-only";

import { and, desc, eq, isNotNull, isNull, like, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { kitPapers, kitProgress, type PaperMark } from "@/lib/db/schema";
import { checkChapter, checkKey } from "@/lib/ict/chapter-check";

import type { KitContent } from "./content";
import type { ResultInput } from "./progress-api";
import { modelTitle } from "./model-name";
import { chooseSets, MAX_SETS, MINUTES_A_MARK, type Own, type Tried } from "./own-exam";
import { answered, askedIn, askedWorth, ticked, type PartsAsked, type PartsResult } from "./parts-set";
import { checkRounds, findSet, modelSets, paperMarks, practiceRows, type KitSets, type SetItem, type SetPaper } from "./sets";
import { recordKitLesson, recordKitSets, recordKitTicks } from "./store";

/*
 * The exam hall (docs/EXAMS.md, 2.4): a paper is a list of the course's practice sets, sat in one go. The server's clock decides, what
 * is written is kept as it is written, and it is marked here; no answer leaves the server before a question is handed in. Every course
 * with practice sets has it. MCQ tests of the question bank stay with the site's own exam engine (lib/exam).
 */
type Row = typeof kitPapers.$inferSelect;
type Item = KitSets["items"][number];

/** After the last second there is still this long for the answers to arrive. */
const GRACE = 60_000;
/** What a question of this item is worth in the paper. */
export const worthOf = (c: KitContent, item: Pick<SetItem, "module" | "worth">) => item.worth ?? (c.marks?.[item.module - c.kit.first] || 5);

const mine = (c: KitContent, userId: string, id: string) => and(eq(kitPapers.id, id), eq(kitPapers.userId, userId), eq(kitPapers.course, c.kit.id));

export async function startPaper(c: KitContent, userId: string, p: { kind: "check" | "model" | "own" | "mistakes"; ref?: string; title?: string; sets: string[]; minutes: number | null; show?: "end" | "each"; asked?: PartsAsked }) {
  // The same one still running: go on with it (two presses, another tab).
  if (p.ref) {
    const [had] = await db.select().from(kitPapers).where(and(eq(kitPapers.userId, userId), eq(kitPapers.course, c.kit.id), eq(kitPapers.ref, p.ref), isNull(kitPapers.submittedAt))).orderBy(desc(kitPapers.startedAt)).limit(1);
    if (had && !over(had) && !!had.expiresAt === (p.minutes !== null) && had.sets.join() === p.sets.join()) return had.id;
  }
  const now = Date.now();
  const [row] = await db
    .insert(kitPapers)
    .values({ userId, course: c.kit.id, kind: p.kind, ref: p.ref ?? null, title: p.title ?? "", sets: p.sets, show: p.show ?? "end", asked: p.asked === "first" || p.asked === "last" ? p.asked : null, startedAt: new Date(now), expiresAt: p.minutes === null ? null : new Date(now + p.minutes * 60_000) })
    .returning({ id: kitPapers.id });
  return row.id;
}

const over = (r: Row, late = GRACE) => !!r.expiresAt && Date.now() > r.expiresAt.getTime() + late;

/** Only what belongs to the paper's sets, and no more than a set can hold. */
const clean = (r: Row, given: Record<string, string[]>) => Object.fromEntries(Object.entries(given).filter(([slug]) => r.sets.includes(slug) && !r.result?.[slug]));

/** Keeps what was written so far. Null: no such paper, or it is over. */
export async function savePaper(c: KitContent, userId: string, id: string, p: { given?: Record<string, string[]>; flags?: string[]; self?: Record<string, number>; ticks?: Record<string, string[]> }) {
  const [r] = await db.select().from(kitPapers).where(mine(c, userId, id));
  if (!r) return null;
  if (p.ticks && r.result) {
    const marked = await tickedMarks(c, r, p.ticks);
    await db.update(kitPapers).set({ result: sql`${kitPapers.result} || ${JSON.stringify(marked)}::jsonb` }).where(mine(c, userId, id));
    if (!p.self && !p.given && !p.flags) return true;
    Object.assign(r.result, marked);
  }
  if (r.submittedAt) {
    if (!p.self || !r.result) return null;
    const result = { ...r.result };
    for (const [slug, x] of Object.entries(p.self)) if (result[slug]?.score === null && !result[slug].ticks) result[slug] = { ...result[slug], self: Math.max(0, Math.min(result[slug].marks, Math.round(x * 2) / 2)) };
    await db.update(kitPapers).set({ result }).where(mine(c, userId, id));
    return true;
  }
  if (over(r)) return null;
  const given = clean(r, p.given ?? {});
  const kept = await db
    .update(kitPapers)
    // One question at a time comes in: joined in the database, so two saves on their way together both stay.
    .set({ given: sql`${kitPapers.given} || ${JSON.stringify(given)}::jsonb`, ...(p.flags ? { flags: p.flags.filter((s) => r.sets.includes(s)) } : {}), savedAt: new Date() })
    .where(and(mine(c, userId, id), isNull(kitPapers.submittedAt)))
    .returning({ id: kitPapers.id });
  return kept.length ? true : null;
}

/** The marks of questions in parts, counted here from the points the learner ticked. Only for those already handed in. */
async function tickedMarks(c: KitContent, r: Row, ticks: Record<string, string[]>) {
  const out: Record<string, PaperMark> = {};
  for (const [slug, list] of Object.entries(ticks)) {
    const f = findSet(c.sets, slug);
    const had = r.result?.[slug];
    if (!had || !f?.item.parts) continue;
    const res = (await c.sets!.mark(slug, r.given[slug] ?? [])) as PartsResult;
    const self = ticked(res.parts, list, askedOf(r));
    out[slug] = { ...had, self, ticks: list.slice(0, 40) };
    if (!f.row.use && !r.asked) await recordKitTicks(c, r.userId, f.row.key, { score: self, total: had.marks, id: r.id });
  }
  return out;
}

const askedOf = (r: Pick<Row, "asked">) => (r.asked ?? undefined) as PartsAsked | undefined;

/** `skip`: a written question left empty is left out of the marks, not marked nought (a unit's check can end with its MCQs). */
async function markSet(c: KitContent, slug: string, given: string[], asked?: PartsAsked, skip = false) {
  const f = findSet(c.sets, slug);
  if (!f) return null;
  const res = (await c.sets!.mark(slug, given)) as { right: number; total: number; score?: number; marks?: number };
  if (f.item.parts) {
    // Marked by the learner, point by point; what was left empty has none until they say so.
    const wrote = answered(given, res.total).some((x, i) => x && askedIn(asked, i));
    return { res, mark: { right: res.right, total: res.total, score: null, ...(wrote || skip ? {} : { self: 0 }), marks: askedWorth(worthOf(c, f.item), asked) } satisfies PaperMark };
  }
  if (f.item.write) {
    // A few lines are not a text, whatever is right about them.
    const least = ((await c.sets!.paper(slug)).write?.words[0] ?? 0) / 2;
    if ((given.join("").match(/\S+/g) ?? []).length < least) return { res, mark: { right: 0, total: Math.max(1, res.total), score: null, marks: worthOf(c, f.item) } satisfies PaperMark };
  }
  // Marks by key ideas are a proposal the learner may change.
  if (f.item.read) return { res, mark: { right: res.right, total: res.total, score: null, self: (res as unknown as { self: number }).self, marks: worthOf(c, f.item) } satisfies PaperMark };
  const mark: PaperMark = f.item.write ? { right: res.right, total: res.total, score: null, marks: worthOf(c, f.item) } : { right: res.right, total: res.total, score: res.score ?? res.right, marks: res.marks ?? res.total };
  return { res, mark };
}

/** Hands in one question of a paper that shows results after each: it is marked and can't be changed any more. */
export async function handInOne(c: KitContent, userId: string, id: string, slug: string, given: string[]) {
  const [r] = await db.select().from(kitPapers).where(mine(c, userId, id));
  if (!r || r.submittedAt || r.show !== "each" || !r.sets.includes(slug) || over(r)) return null;
  const text = r.result?.[slug] ? (r.given[slug] ?? []) : given;
  const m = await markSet(c, slug, text, askedOf(r), r.kind === "check");
  if (!m) return null;
  if (!r.result?.[slug])
    await db
      .update(kitPapers)
      .set({ given: sql`${kitPapers.given} || ${JSON.stringify({ [slug]: text })}::jsonb`, result: sql`coalesce(${kitPapers.result}, '{}'::jsonb) || ${JSON.stringify({ [slug]: m.mark })}::jsonb`, savedAt: new Date() })
      .where(and(mine(c, userId, id), isNull(kitPapers.submittedAt)));
  return { ...m, rules: c.rules?.(findSet(c.sets, slug)!.item.id) };
}

/** Hands the paper in. What arrives after the time is up is left out; what was saved before counts. False: no such paper. */
export async function submitPaper(c: KitContent, userId: string, id: string, given: Record<string, string[]> = {}): Promise<boolean> {
  const [r] = await db.select().from(kitPapers).where(mine(c, userId, id));
  if (!r) return false;
  if (!r.submittedAt) await finish(c, r, over(r) ? {} : clean(r, given));
  return true;
}

/** Calls off a paper that is still being written: it goes, with what was written. False: none, or it was handed in. */
export async function cancelPaper(c: KitContent, userId: string, id: string): Promise<boolean> {
  return (await db.delete(kitPapers).where(and(mine(c, userId, id), isNull(kitPapers.submittedAt))).returning({ id: kitPapers.id })).length > 0;
}

async function finish(c: KitContent, r: Row, more: Record<string, string[]>) {
  const given = { ...r.given, ...more };
  const result: Record<string, PaperMark> = {};
  for (const slug of r.sets) {
    const m = r.result?.[slug] ? { mark: r.result[slug] } : await markSet(c, slug, given[slug] ?? [], askedOf(r), r.kind === "check");
    if (m) result[slug] = m.mark;
  }
  const [done] = await db.update(kitPapers).set({ given, result, submittedAt: new Date() }).where(and(eq(kitPapers.id, r.id), isNull(kitPapers.submittedAt))).returning();
  // Handed in from another tab a moment ago: that one stands.
  if (!done) return (await db.select().from(kitPapers).where(eq(kitPapers.id, r.id)))[0];
  const wrote = Object.values(given).some((g) => g.some((x) => x.trim()));
  if (wrote) await keep(c, done).catch((err) => console.error(`[papers ${c.kit.id}] progress not kept:`, err));
  return done;
}

/** HSC ICT keeps its lessons and checks in tables of its own (lib/ict/progress.ts). */
const recordIct = async (...a: [string, string, ResultInput]) => (await import("@/lib/ict/progress")).recordLesson(...a);

/** Its place in the learner's progress: the check's result, or each practice set's own. */
async function keep(c: KitContent, r: Row) {
  const marks = Object.entries(r.result ?? {});
  // Questions the learner marks themselves say nothing yet: a check is counted by the others.
  const sum = marks.filter(([slug]) => !findSet(c.sets, slug)?.item.parts).reduce((s, [, m]) => ({ right: s.right + m.right, total: s.total + m.total }), { right: 0, total: 0 });
  if (r.kind === "check" && r.ref) return (c.kit.id === "ict" ? recordIct : (...a: [string, string, ResultInput]) => recordKitLesson(c, ...a, true))(r.userId, r.ref, { score: Math.min(50, Math.round(sum.total > 50 ? (sum.right / sum.total) * 50 : sum.right)), total: Math.min(50, sum.total), done: sum.total > 0 && sum.right / sum.total >= 0.6, id: r.id });
  const rows = marks.flatMap(([slug, m]) => {
    const f = findSet(c.sets, slug);
    const some = (r.given[slug] ?? []).some((x) => x.trim());
    return f && !f.row.use && !f.item.parts && some ? [{ key: f.row.key, score: m.right, total: m.total, answers: r.given[slug] }] : [];
  });
  if (rows.length) await recordKitSets(c, r.userId, rows, r.id);
}

/** A rule's name, its reason and its lesson. */
export type PartRules = Record<string, { name: string; why: string; lesson: string }>;
/** What the browser needs of a question: how it is shown, never how it is marked. */
export type PaperPart = {
  slug: string;
  item: Omit<SetItem, "module" | "name">;
  name: string;
  title: string;
  marks: number;
  /** Address of its unit, for the lessons its rules lead to. */
  unit: string;
  paper: SetPaper;
  /** A question in parts, after handing in: the one after it in its item. */
  next?: string;
  /** After it was handed in: marked, with the answers. */
  res?: unknown;
  /** … and where its rules are taught. */
  rules?: PartRules;
};
export type PaperView = {
  id: string;
  kind: string;
  ref: string | null;
  /** A unit's check: the address of that unit. */
  home: string | null;
  title: string;
  /** The same in English, where it has such a name. */
  titleEn?: string;
  show: "end" | "each";
  /** Of questions in parts only these. */
  asked?: PartsAsked;
  /** So many of the questions in parts are to be answered. */
  choose?: number;
  now: string;
  startedAt: string;
  expiresAt: string | null;
  submittedAt: string | null;
  given: Record<string, string[]>;
  flags: string[];
  result: Record<string, PaperMark> | null;
  parts: PaperPart[];
  /** The one before it of the same kind, to compare with. */
  before: { score: number; marks: number; at: string } | null;
  /** What the learner got before in the same items, over their last papers (in the whole paper's marks). */
  past: Record<string, { score: number; marks: number }>;
};

const partOfItem = (c: KitContent, item: Item) => {
  const { id, ask, each, choices, box, open, rewrite, hunt, words, marks, write, order, read, typed, parts, mcq } = item;
  return { item: { id, ask, each, choices, box, open, rewrite, hunt, words, marks, write, order, read, typed, parts, mcq }, name: item.name, marks: worthOf(c, item), unit: c.units.find((u) => u.n === item.module)!.slug };
};

/** The learner's own paper. One whose time ran out while nobody looked is handed in first. */
export async function readPaper(c: KitContent, userId: string, id: string): Promise<PaperView | null> {
  let [r] = await db.select().from(kitPapers).where(mine(c, userId, id));
  if (!r) return null;
  if (!r.submittedAt && over(r)) r = await finish(c, r, {});
  const parts = await Promise.all(
    r.sets.map(async (slug): Promise<PaperPart | null> => {
      const f = findSet(c.sets, slug);
      if (!f) return null;
      const shown = !!r.submittedAt || !!r.result?.[slug];
      const [paper, marked] = await Promise.all([c.sets!.paper(slug), shown ? markSet(c, slug, r.given[slug] ?? [], askedOf(r)) : null]);
      // Against the clock there are no ideas and no first sentences.
      const write = paper.write && r.expiresAt ? { ...paper.write, ideas: [], plan: [], openers: [], phrases: [], vocab: [] } : paper.write;
      return { slug, ...partOfItem(c, f.item), ...(f.item.parts ? { marks: askedWorth(worthOf(c, f.item), askedOf(r)) } : {}), title: f.row.title, paper: { ...paper, ...(write ? { write } : {}) }, ...(marked && f.item.parts && f.next ? { next: f.next } : {}), ...(marked ? { res: marked.res, rules: c.rules?.(f.item.id) } : {}) };
    }),
  );
  // A model test is compared with the one before it of the same shape, a check with the unit's one before it.
  const [last] = r.submittedAt && r.ref ? await db.select().from(kitPapers).where(and(eq(kitPapers.userId, userId), eq(kitPapers.course, c.kit.id), r.kind === "model" ? like(kitPapers.ref, r.ref.replace(/\d+$/, "%")) : eq(kitPapers.ref, r.ref), sql`${kitPapers.submittedAt} < ${r.submittedAt.toISOString()}::timestamptz`)).orderBy(desc(kitPapers.submittedAt)).limit(1) : [];
  const earlier = r.submittedAt
    ? await db
        .select({ result: kitPapers.result })
        .from(kitPapers)
        .where(and(eq(kitPapers.userId, userId), eq(kitPapers.course, c.kit.id), sql`${kitPapers.submittedAt} < ${r.submittedAt.toISOString()}::timestamptz`))
        .orderBy(desc(kitPapers.submittedAt))
        .limit(10)
    : [];
  return {
    id: r.id,
    kind: r.kind,
    ref: r.ref,
    past: byItem(earlier.flatMap((e) => Object.entries(e.result ?? {}))),
    home: c.units.find((u) => u.n === checkChapter(r.ref ?? ""))?.slug ?? null,
    ...titlesOf(c, r),
    show: r.show === "each" ? "each" : "end",
    ...(r.asked ? { asked: askedOf(r) } : {}),
    ...(groupOf(c, r)?.choose ? { choose: groupOf(c, r)!.choose } : {}),
    now: new Date().toISOString(),
    startedAt: r.startedAt.toISOString(),
    expiresAt: r.expiresAt?.toISOString() ?? null,
    submittedAt: r.submittedAt?.toISOString() ?? null,
    given: r.given,
    flags: r.flags,
    result: r.result,
    parts: parts.filter((p) => p !== null),
    before: last && scoreOf(c, last).score ? { ...scoreOf(c, last), at: last.submittedAt!.toISOString() } : null,
  };
}

/** Marks got and possible; writing counts with the learner's own marks, or not at all until they gave them. */
const scoreOf = (c: KitContent, r: Pick<Row, "result" | "ref" | "sets">) => paperMarks(r.result, groupOf(c, r)?.choose, r.sets.filter((slug) => findSet(c.sets, slug)?.item.parts));

/** The group a model test belongs to. */
const groupOf = (c: KitContent, r: { ref: string | null }) => ((id) => (id ? c.models?.find((g) => g.id === id) : undefined))(/^model:(.+)-\d+$/.exec(r.ref ?? "")?.[1]);

/** Marks by item; a text without marks yet doesn't count. */
function byItem(marks: [string, PaperMark][]) {
  const items: Record<string, { score: number; marks: number }> = {};
  for (const [slug, m] of marks) {
    const got = m.score ?? m.self;
    // A question in parts that was left alone (five of eight are asked) says nothing about the learner.
    if (got === undefined || (!got && !m.right && m.score === null)) continue;
    const at = (items[slug.replace(/-\d+$/, "")] ??= { score: 0, marks: 0 });
    at.score += got;
    at.marks += m.marks;
  }
  return items;
}

/** A model test is called after its group and number, in the reader's language; any other paper as it was named. */
function titlesOf(c: KitContent, r: { ref: string | null; title: string }) {
  const [, group, no] = /^model:(.+)-(\d+)$/.exec(r.ref ?? "") ?? [];
  const m = group && c.models?.find((g) => g.id === group);
  if (!m) return { title: r.title };
  const named = m.names?.[Number(no) - 1];
  if (named) return { title: named.bn, titleEn: named.en };
  const part = m !== c.models![0];
  return { title: modelTitle(Number(no), "bn", part ? m.bn : undefined), titleEn: modelTitle(Number(no), "en", part ? m.en : undefined) };
}

export type PaperRow = { id: string; kind: string; ref: string | null; title: string; titleEn?: string; at: string; expiresAt: string | null; open: boolean; score: number; marks: number; sets: number; slugs: string[]; items: Record<string, { score: number; marks: number }> };
/** The learner's last papers, and the ones still open. */
export async function listPapers(c: KitContent, userId: string, ref?: string | null, most = 20): Promise<PaperRow[]> {
  const rows = await db.select().from(kitPapers).where(and(eq(kitPapers.userId, userId), eq(kitPapers.course, c.kit.id), ...(ref ? [eq(kitPapers.ref, ref)] : []))).orderBy(desc(kitPapers.startedAt)).limit(most);
  return rows
    .filter((r) => r.submittedAt || !over(r))
    .map((r) => {
      const items = byItem(Object.entries(r.result ?? {}));
      return { id: r.id, kind: r.kind, ref: r.ref, ...titlesOf(c, r), at: (r.submittedAt ?? r.startedAt).toISOString(), expiresAt: r.expiresAt?.toISOString() ?? null, open: !r.submittedAt, ...scoreOf(c, r), sets: r.sets.length, slugs: r.sets, items };
    });
}

/** How the learner wants a unit's check: with a clock (at the board's pace or slower), when the results show, how many whole questions, which one first (from 0). */
export type CheckAs = { timed: boolean; pace?: number; show?: "end" | "each"; many?: number; round?: number; /** Of a check with an MCQ part, that alone. */ mcq?: boolean };
/** Minutes the board gives for questions of these items. */
export const boardMinutes = (c: KitContent, items: Pick<SetItem, "module" | "worth" | "pace">[]) => items.reduce((s, i) => s + worthOf(c, i) * (i.pace ?? MINUTES_A_MARK), 0);
/** A unit's check in the exam hall: those of its kept rounds that were handed in least, or from the one they chose. */
export async function startCheck(c: KitContent, userId: string, n: number, { timed, pace = 1, show = timed ? "end" : "each", many = 1, round, mcq }: CheckAs) {
  const all = checkRounds(c, n);
  const rounds = mcq ? all?.map((r) => r.filter((s) => findSet(c.sets, s)!.item.mcq)) : all;
  if (rounds?.some((r) => !r.length)) return null;
  if (!rounds || (round ?? 0) >= rounds.length) return null;
  const ref = checkKey(n, c.kit.unit);
  const had = await db.select({ sets: kitPapers.sets }).from(kitPapers).where(and(eq(kitPapers.userId, userId), eq(kitPapers.course, c.kit.id), eq(kitPapers.ref, ref), isNotNull(kitPapers.submittedAt)));
  const used = (k: number) => had.filter((h) => h.sets.includes(rounds[k][0])).length;
  const order = rounds.map((_, k) => k).sort((a, b) => (a === round ? -1 : b === round ? 1 : used(a) - used(b) || a - b));
  const sets = order.slice(0, Math.max(1, many)).flatMap((k) => rounds[k]);
  const board = boardMinutes(c, sets.map((s) => findSet(c.sets, s)!.item));
  return startPaper(c, userId, { kind: "check", ref, title: c.units.find((u) => u.n === n)?.title, sets, minutes: timed ? Math.ceil(board * pace) : null, show });
}

/** What the learner did with each practice set so far. */
async function triedSets(c: KitContent, userId: string): Promise<Tried> {
  const rows = await db
    .select({ key: kitProgress.lesson, last: kitProgress.lastScore, total: kitProgress.total })
    .from(kitProgress)
    .where(and(eq(kitProgress.userId, userId), eq(kitProgress.course, c.kit.id), like(kitProgress.lesson, "set%")));
  return Object.fromEntries(rows.map((r) => [r.key, r]));
}
/** The items an own exam can be made of, in the order of the paper. */
export const ownItems = (c: KitContent) => (c.sets?.items ?? []).filter((i) => practiceRows(i).length).map((i) => ({ id: i.id, rows: i.rows, worth: worthOf(c, i) }));

/** An exam of the learner's own choosing. `most`: how many sets of each item are open to them. Null: nothing fits the choice. */
export async function startOwn(c: KitContent, userId: string, own: Own, most: number, title?: string) {
  const sets = chooseSets(ownItems(c), own, await triedSets(c, userId), most);
  return sets.length ? startPaper(c, userId, { kind: own.source === "wrong" ? "mistakes" : "own", title, sets, minutes: own.minutes, show: own.show, asked: own.asked }) : null;
}

/** The very same questions as a friend's exam (its link names them). Null: one of them is no practice set, or shut for this learner. */
export async function startSame(c: KitContent, userId: string, slugs: string[], most: number, p: { minutes: number | null; show: "end" | "each"; title?: string; asked?: PartsAsked }) {
  const sets = [...new Set(slugs)];
  const ok = sets.length > 0 && sets.length <= MAX_SETS && sets.every((slug) => ((f) => !!f && !f.row.use && f.row.n <= most)(findSet(c.sets, slug)));
  // One question alone is called after itself.
  const title = p.title ?? (sets.length === 1 ? findSet(c.sets, sets[0])?.row.title : undefined);
  return ok ? startPaper(c, userId, { kind: "own", ...p, title, sets }) : null;
}

/** The questions of a paper of theirs that lost marks, once more. Null: there is no such paper, or it was all right. */
export async function startWrong(c: KitContent, userId: string, id: string) {
  const [r] = await db.select().from(kitPapers).where(mine(c, userId, id));
  if (!r?.submittedAt) return null;
  const sets = r.sets.filter((slug) => ((m) => !!m && ((m.score ?? m.self ?? 0) < m.marks))(r.result?.[slug]));
  return sets.length ? startPaper(c, userId, { kind: "mistakes", title: r.title, sets, minutes: null, show: "each", asked: askedOf(r) }) : null;
}

/** A model test against the clock. Null: there is no such one. */
export async function startModel(c: KitContent, userId: string, group: string, n: number) {
  const sets = modelSets(c, group, n);
  return sets && startPaper(c, userId, { kind: "model", ref: `model:${group}-${n}`, title: titlesOf(c, { ref: `model:${group}-${n}`, title: "" }).title, sets, minutes: c.models!.find((m) => m.id === group)!.minutes, show: "end" });
}

import "server-only";

import { and, eq, getTableColumns, gt, isNotNull, isNull, lt, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { sathiAnswers } from "@/lib/db/schema";
import { forget, memo } from "@/lib/memo";

import { meaningfulTerms, stripPersonal, type Lang } from "./agent-core";
import { liveConfig } from "./config";
import { unsigned } from "@/lib/ict/tutor-rules";
import { normalize, search, type HelpDoc } from "./search";

/*
 * Disha's learned answers (table sathi_answers). Asked something its knowledge and the help articles
 * don't cover, Disha first looks here — the same question, or a close one — and answers with one of
 * the stored versions, so a question is sent to an AI model only once. A new AI answer is stored
 * with all its versions; editors correct or add answers in Admin → Disha answers.
 */

export type Learned = { id: string; question: string; aliases: string[]; answers: string[]; keywords: string[]; kind: string; first: boolean; human: boolean };
type LearnedDoc = HelpDoc & { entry: Learned };

const KEY = "sathi:learned:";
/** Search score that is a close question on its own (the same bar as Disha's own knowledge)… */
const CLOSE = 5;
/** …or a lower score when the question holds every key word of the stored one. */
const NEAR = 3;

/** Every live learned answer of a language (kept per isolate for two minutes). */
async function liveAnswers(lang: Lang): Promise<Learned[]> {
  return memo(`${KEY}${lang}`, 2 * 60_000, () => live(lang));
}

const live = (lang: Lang, more?: SQL): Promise<Learned[]> =>
  db
    .select({ id: sathiAnswers.id, question: sathiAnswers.question, aliases: sathiAnswers.aliases, answers: sathiAnswers.answers, keywords: sathiAnswers.keywords, kind: sathiAnswers.kind, first: sathiAnswers.first, human: sathiAnswers.human })
    .from(sathiAnswers)
    .where(and(eq(sathiAnswers.locale, lang), eq(sathiAnswers.status, "live"), isNull(sathiAnswers.trashedAt), or(isNull(sathiAnswers.expiresAt), gt(sathiAnswers.expiresAt, new Date())), more));

const numbersIn = (s: string) => (s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).match(/\d+/g) ?? []).sort().join(",");

/** Every meaningful word of the stored question is in the new one ("photosynthesis meaning" ⊇ "what is photosynthesis"). */
function coversKeyWords(message: string, stored: string): boolean {
  const need = meaningfulTerms(stored);
  if (!need.length) return false;
  const have = new Set(meaningfulTerms(message).map((t) => normalize(t)));
  return need.every((t) => have.has(normalize(t)));
}

/** One version, chosen at random, so the same question doesn't always get the same words. */
export function pickVersion(answers: string[], rand = Math.random()): string | null {
  const ok = answers.map((a) => a.trim()).filter(Boolean);
  return ok.length ? ok[Math.min(ok.length - 1, Math.floor(rand * ok.length))]! : null;
}

/** The stored answer that fits: the same question (or one of its other wordings) first, then the closest above the bar. */
export function matchLearned(message: string, all: Learned[], strict = false): Learned | null {
  const norm = normalize(stripPersonal(message));
  const same = all.find((e) => [e.question, ...e.aliases].some((q) => normalize(q) === norm));
  if (same) return same;
  // "1010 to decimal" never answers "1011 to decimal": numbers must be the same.
  const digits = numbersIn(message);
  const docs: LearnedDoc[] = all.filter((e) => numbersIn(e.question) === digits).map((e) => ({ id: e.id, title: e.question, body: e.answers[0] ?? "", keywords: [...e.keywords, ...e.aliases], entry: e }));
  const top = search(message, docs, 1)[0];
  if (!top) return null;
  const covers = [top.doc.entry.question, ...top.doc.entry.aliases].some((q) => coversKeyWords(message, q));
  return (strict ? top.score >= CLOSE && covers : top.score >= CLOSE || (top.score >= NEAR && covers)) ? top.doc.entry : null;
}

export type LearnedHit = { id: string; text: string; question: string; human: boolean };

/**
 * The stored answer for this question, if Disha has one. `first`: only the corrections that come
 * before everything else Disha knows, which must fit closely. Counts the use (in the background).
 */
export async function learnedAnswer(message: string, lang: Lang, o: { first?: boolean; dry?: boolean } = {}): Promise<LearnedHit | null> {
  // A correction to this very question is read fresh: whoever reported it is told at once and asks again.
  const [all, now] = await Promise.all([liveAnswers(lang).catch(() => [] as Learned[]), o.first ? live(lang, and(eq(sathiAnswers.norm, normalize(stripPersonal(message))), sathiAnswers.first)).catch(() => []) : []]);
  const hit = now[0] ?? matchLearned(message, o.first ? all.filter((e) => e.first) : all, o.first);
  if (!hit) return null;
  const text = pickVersion(hit.answers);
  if (!text && !hit.human) return null;
  if (!o.dry)
    void db
      .update(sathiAnswers)
      .set({ uses: sql`${sathiAnswers.uses} + 1` })
      .where(eq(sathiAnswers.id, hit.id))
      .catch(() => {});
  return { id: hit.id, text: unsigned(text ?? "", message).replace(/আমি সাথী/g, "আমি দিশা").replace(/\bSathi\b/g, "Disha"), question: hit.question, human: hit.human };
}

/** Prices, plans and credits change: Disha reads them from the database each time, never from a kept answer. */
export const changesOften = (question: string) => /দাম|মূল্য|প্ল্যান|ক্রেডিট|সাবস্ক্রিপশন|ট্রায়াল|কত টাকা|\b(price|pricing|plan|credits?|subscription|trial|cost)\b/i.test(question);

/** Keep a new AI answer (all its versions). The same question asked again later is answered from here. */
export async function rememberAnswer(input: { lang: Lang; question: string; answers: string[]; kind: "help" | "study"; provider?: string | null; model?: string | null }): Promise<void> {
  const question = stripPersonal(input.question).trim().slice(0, 300);
  const answers = [...new Set(input.answers.map((a) => a.trim()).filter((a) => a.length > 4))].slice(0, 5);
  const norm = normalize(question);
  if (!norm || !answers.length || (input.kind === "help" && changesOften(question))) return;
  await db
    .insert(sathiAnswers)
    .values({ locale: input.lang, question, norm, answers, kind: input.kind, source: "ai", /** The owner may want to read new answers first (Admin → Disha settings). */ status: (await liveConfig()).settings.learn === "approve" ? "pending" : "live", provider: input.provider ?? null, model: input.model ?? null })
    .onConflictDoNothing();
  forgetLearned();
}

/** After an edit: this isolate reads the answers again (others within two minutes). */
export function forgetLearned() {
  forget(KEY);
}

/* ------------------------------------------------------------------ admin */

export type LearnedRow = typeof sathiAnswers.$inferSelect;
export type LearnedStatus = "live" | "hidden" | "pending";
const PAGE = 30;
const kept = isNull(sathiAnswers.trashedAt);

/** Admin list: newest change first, by status, with a text search over question and answers. */
export async function listLearned(f: { status: LearnedStatus; q?: string; locale?: string; sort?: "used" | "unhelpful"; page: number }) {
  const where = [eq(sathiAnswers.status, f.status), kept];
  if (f.locale) where.push(eq(sathiAnswers.locale, f.locale));
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    where.push(sql`(${sathiAnswers.question} ilike ${like} or ${sathiAnswers.answers}::text ilike ${like} or array_to_string(${sathiAnswers.aliases}, ' ') ilike ${like})`);
  }
  const rows = await db
    .select({ ...getTableColumns(sathiAnswers), total: totalRows })
    .from(sathiAnswers)
    .where(and(...where))
    .orderBy(f.sort === "used" ? sql`${sathiAnswers.uses} desc` : f.sort === "unhelpful" ? sql`${sathiAnswers.unhelpful} desc, ${sathiAnswers.uses} desc` : sql`${sathiAnswers.updatedAt} desc`)
    .limit(PAGE)
    .offset((f.page - 1) * PAGE);
  return paged(rows, f.page, PAGE);
}

export async function learnedCounts(): Promise<Record<LearnedStatus, number>> {
  const rows = await db.select({ status: sathiAnswers.status, n: sql<number>`count(*)::int` }).from(sathiAnswers).where(kept).groupBy(sathiAnswers.status);
  const n = (s: LearnedStatus) => rows.find((r) => r.status === s)?.n ?? 0;
  return { live: n("live"), hidden: n("hidden"), pending: n("pending") };
}

export async function getLearned(id: string): Promise<LearnedRow | null> {
  const [row] = await db
    .select()
    .from(sathiAnswers)
    .where(and(eq(sathiAnswers.id, id), kept))
    .limit(1);
  return row ?? null;
}

export type OpenQuestion = { query: string; locale: string; n: number; last: Date; also: string[] };

/**
 * Questions Disha couldn't answer lately (nothing in its knowledge, no AI either) that have no
 * learned answer yet: the editor's to-do list, most asked first, the same question in other words together.
 */
export async function unansweredQuestions(limit = 15): Promise<OpenQuestion[]> {
  const rows = await db.execute<{ query: string; locale: string; n: number; last: Date }>(sql`
    select s.query, s.locale, count(*)::int as n, max(s.created_at) as last
    from help_searches s
    where s.source = 'assistant' and s.results = 0 and s.created_at > now() - interval '30 days'
      and not exists (select 1 from sathi_answers a where a.locale = s.locale and a.norm = s.query)
    group by s.query, s.locale
    order by n desc, last desc
    limit 400`);
  return groupQuestions([...rows].map((r) => ({ ...r, last: new Date(r.last) }))).slice(0, limit);
}

/** Questions with the same key words (in any order) are one question. */
export function groupQuestions(rows: { query: string; locale: string; n: number; last: Date }[]): OpenQuestion[] {
  const by = new Map<string, OpenQuestion>();
  for (const r of rows) {
    const words = [...new Set(meaningfulTerms(r.query).map((t) => normalize(t)))].sort();
    const key = `${r.locale}:${words.length ? words.join(" ") : r.query}`;
    const g = by.get(key);
    if (!g) by.set(key, { ...r, also: [] });
    else {
      g.n += r.n;
      g.also.push(r.query);
      if (r.last > g.last) g.last = r.last;
    }
  }
  return [...by.values()].sort((a, b) => b.n - a.n || b.last.getTime() - a.last.getTime());
}

export type LearnedInput = { locale: Lang; question: string; answers: string[]; keywords: string[]; aliases?: string[]; kind: "help" | "study"; status: LearnedStatus; first?: boolean; human?: boolean; expiresAt?: Date | null };

/** Create or change an answer by hand (source becomes "admin"). Returns its id. */
export async function saveLearned(id: string | null, v: LearnedInput, by: string): Promise<string> {
  const values = { ...v, question: v.question.trim(), norm: normalize(v.question), source: "admin" as const, editedBy: by, updatedAt: new Date() };
  let out: string;
  if (id) {
    // Readers' votes were about the old words.
    await db.update(sathiAnswers).set({ ...values, helped: 0, unhelpful: 0 }).where(eq(sathiAnswers.id, id));
    out = id;
  } else {
    const [row] = await db.insert(sathiAnswers).values(values).returning({ id: sathiAnswers.id });
    out = row!.id;
  }
  forgetLearned();
  return out;
}

/** The entry this question is kept under already, whatever its status. */
export async function learnedFor(locale: string, question: string): Promise<LearnedRow | null> {
  const [row] = await db
    .select()
    .from(sathiAnswers)
    .where(and(eq(sathiAnswers.locale, locale), eq(sathiAnswers.norm, normalize(question)), kept))
    .limit(1);
  return row ?? null;
}

export async function setLearnedStatus(id: string, status: LearnedStatus, by: string) {
  await db.update(sathiAnswers).set({ status, editedBy: by, updatedAt: new Date() }).where(eq(sathiAnswers.id, id));
  forgetLearned();
}

/** Two entries for one question become one: `from`'s wording finds `into`, and `from` goes to the bin. */
export async function mergeLearned(into: string, from: string, by: string): Promise<boolean> {
  const [a, b] = await Promise.all([getLearned(into), getLearned(from)]);
  if (!a || !b || a.id === b.id || a.locale !== b.locale) return false;
  await db
    .update(sathiAnswers)
    .set({ aliases: [...new Set([...a.aliases, b.question, ...b.aliases])].slice(0, 30), keywords: [...new Set([...a.keywords, ...b.keywords])].slice(0, 30), editedBy: by, updatedAt: new Date() })
    .where(eq(sathiAnswers.id, a.id));
  return trashLearned(b.id, by);
}

/** Pairs that answer much the same question, for an editor to join or correct. */
/** Ways of asking the same thing: "কী", "কাকে বলে", "define". */
const ASKING = new Set("কী কি কাকে বলে বলতে বোঝায় বোঝ সংজ্ঞা দাও লেখো অর্থ মানে define definition meaning mean explain what is".split(" ").map((w) => normalize(w)));
export function similarPairs(rows: Pick<LearnedRow, "id" | "locale" | "question" | "answers">[], limit = 40): { a: string; b: string; same: boolean }[] {
  const docs = rows.map((r) => ({ id: r.id, locale: r.locale, digits: numbersIn(r.question), words: new Set(meaningfulTerms(r.question).map((t) => normalize(t)).filter((t) => !ASKING.has(t))), answer: normalize(r.answers[0] ?? "") }));
  const out: { a: string; b: string; same: boolean; score: number }[] = [];
  for (let i = 0; i < docs.length; i++)
    for (let j = i + 1; j < docs.length; j++) {
      const [x, y] = [docs[i]!, docs[j]!];
      if (x.locale !== y.locale || x.digits !== y.digits || !x.words.size || !y.words.size) continue;
      const common = [...x.words].filter((w) => y.words.has(w)).length;
      const score = common / (x.words.size + y.words.size - common);
      if (score >= 0.75) out.push({ a: x.id, b: y.id, same: x.answer === y.answer, score });
    }
  return out.sort((p, q) => q.score - p.score).slice(0, limit);
}

export async function similarLearned() {
  const rows = await db.select().from(sathiAnswers).where(and(eq(sathiAnswers.status, "live"), kept)).orderBy(sql`${sathiAnswers.uses} desc`).limit(1500);
  const by = new Map(rows.map((r) => [r.id, r]));
  return similarPairs(rows).map((p) => ({ a: by.get(p.a)!, b: by.get(p.b)!, same: p.same }));
}

export const allLearned = () => db.select().from(sathiAnswers).where(kept).orderBy(sathiAnswers.locale, sathiAnswers.question).limit(10_000);

/** Into the bin; its question is free to be answered anew. Back or erased from Admin → Trash. */
export async function trashLearned(id: string, by: string): Promise<boolean> {
  const done = await db
    .update(sathiAnswers)
    .set({ trashedAt: new Date(), trashedBy: by, norm: sql`${sathiAnswers.norm} || ' #' || ${sathiAnswers.id}::text` })
    .where(and(eq(sathiAnswers.id, id), kept))
    .returning({ id: sathiAnswers.id });
  forgetLearned();
  return done.length > 0;
}

/** False when it isn't in the bin, or the question has another answer by now. */
export async function restoreLearned(id: string): Promise<boolean> {
  const [row] = await db.select().from(sathiAnswers).where(and(eq(sathiAnswers.id, id), isNotNull(sathiAnswers.trashedAt)));
  if (!row || (await learnedFor(row.locale, row.question))) return false;
  await db.update(sathiAnswers).set({ trashedAt: null, trashedBy: null, norm: normalize(row.question) }).where(eq(sathiAnswers.id, id));
  forgetLearned();
  return true;
}

export async function purgeLearned(where: { id: string } | { before: Date }): Promise<number> {
  const done = await db
    .delete(sathiAnswers)
    .where(and(isNotNull(sathiAnswers.trashedAt), "id" in where ? eq(sathiAnswers.id, where.id) : lt(sathiAnswers.trashedAt, where.before)))
    .returning({ id: sathiAnswers.id });
  return done.length;
}

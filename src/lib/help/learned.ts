import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { sathiAnswers } from "@/lib/db/schema";
import { forget, memo } from "@/lib/memo";

import { meaningfulTerms, stripPersonal, type Lang } from "./agent-core";
import { normalize, search, type HelpDoc } from "./search";

/*
 * Disha's learned answers (table sathi_answers). Asked something its knowledge and the help articles
 * don't cover, Disha first looks here — the same question, or a close one — and answers with one of
 * the stored versions, so a question is sent to an AI model only once. A new AI answer is stored
 * with all its versions; editors correct or add answers in Admin → Disha answers.
 */

export type Learned = { id: string; question: string; answers: string[]; keywords: string[]; kind: string };
type LearnedDoc = HelpDoc & { entry: Learned };

const KEY = "sathi:learned:";
/** Search score that is a close question on its own (the same bar as Disha's own knowledge)… */
const CLOSE = 5;
/** …or a lower score when the question holds every key word of the stored one. */
const NEAR = 3;

/** Every live learned answer of a language (kept per isolate for two minutes). */
async function liveAnswers(lang: Lang): Promise<Learned[]> {
  return memo(`${KEY}${lang}`, 2 * 60_000, () =>
    db
      .select({ id: sathiAnswers.id, question: sathiAnswers.question, answers: sathiAnswers.answers, keywords: sathiAnswers.keywords, kind: sathiAnswers.kind })
      .from(sathiAnswers)
      .where(and(eq(sathiAnswers.locale, lang), eq(sathiAnswers.status, "live"))),
  );
}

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

/**
 * The stored answer for this question, if Disha has learned one: the same question first, then the
 * closest one above the bar. Counts the use (in the background).
 */
export async function learnedAnswer(message: string, lang: Lang): Promise<{ id: string; text: string; question: string } | null> {
  const all = await liveAnswers(lang).catch(() => [] as Learned[]);
  if (!all.length) return null;
  const norm = normalize(stripPersonal(message));
  let hit: Learned | undefined = all.find((e) => normalize(e.question) === norm);
  if (!hit) {
    // "1010 to decimal" never answers "1011 to decimal": numbers must be the same.
    const digits = numbersIn(message);
    const docs: LearnedDoc[] = all.filter((e) => numbersIn(e.question) === digits).map((e) => ({ id: e.id, title: e.question, body: e.answers[0] ?? "", keywords: e.keywords, entry: e }));
    const top = search(message, docs, 1)[0];
    if (top && (top.score >= CLOSE || (top.score >= NEAR && coversKeyWords(message, top.doc.entry.question)))) hit = top.doc.entry;
  }
  if (!hit) return null;
  const text = pickVersion(hit.answers);
  if (!text) return null;
  void db
    .update(sathiAnswers)
    .set({ uses: sql`${sathiAnswers.uses} + 1` })
    .where(eq(sathiAnswers.id, hit.id))
    .catch(() => {});
  return { id: hit.id, text: text.replace(/আমি সাথী/g, "আমি দিশা").replace(/\bSathi\b/g, "Disha"), question: hit.question };
}

/** Keep a new AI answer (all its versions). The same question asked again later is answered from here. */
export async function rememberAnswer(input: { lang: Lang; question: string; answers: string[]; kind: "help" | "study"; provider?: string | null; model?: string | null }): Promise<void> {
  const question = stripPersonal(input.question).trim().slice(0, 300);
  const answers = [...new Set(input.answers.map((a) => a.trim()).filter((a) => a.length > 4))].slice(0, 5);
  const norm = normalize(question);
  if (!norm || !answers.length) return;
  await db
    .insert(sathiAnswers)
    .values({ locale: input.lang, question, norm, answers, kind: input.kind, source: "ai", provider: input.provider ?? null, model: input.model ?? null })
    .onConflictDoNothing();
  forgetLearned();
}

/** After an edit: this isolate reads the answers again (others within two minutes). */
export function forgetLearned() {
  forget(KEY);
}

/* ------------------------------------------------------------------ admin */

export type LearnedRow = typeof sathiAnswers.$inferSelect;
const PAGE = 30;

/** Admin list: newest change first, by status, with a text search over question and answers. */
export async function listLearned(f: { status: "live" | "hidden"; q?: string; locale?: string; page: number }) {
  const where = [eq(sathiAnswers.status, f.status)];
  if (f.locale) where.push(eq(sathiAnswers.locale, f.locale));
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    where.push(sql`(${sathiAnswers.question} ilike ${like} or ${sathiAnswers.answers}::text ilike ${like})`);
  }
  const rows = await db
    .select()
    .from(sathiAnswers)
    .where(and(...where))
    .orderBy(sql`${sathiAnswers.updatedAt} desc`)
    .limit(PAGE + 1)
    .offset((f.page - 1) * PAGE);
  return { rows: rows.slice(0, PAGE), hasNext: rows.length > PAGE };
}

export async function learnedCounts(): Promise<{ live: number; hidden: number }> {
  const rows = await db.select({ status: sathiAnswers.status, n: sql<number>`count(*)::int` }).from(sathiAnswers).groupBy(sathiAnswers.status);
  return { live: rows.find((r) => r.status === "live")?.n ?? 0, hidden: rows.find((r) => r.status === "hidden")?.n ?? 0 };
}

export async function getLearned(id: string): Promise<LearnedRow | null> {
  const [row] = await db.select().from(sathiAnswers).where(eq(sathiAnswers.id, id)).limit(1);
  return row ?? null;
}

/**
 * Questions Disha couldn't answer lately (nothing in its knowledge, no AI either) that have no
 * learned answer yet: the editor's to-do list, most asked first.
 */
export async function unansweredQuestions(limit = 15): Promise<{ query: string; locale: string; n: number; last: Date }[]> {
  const rows = await db.execute<{ query: string; locale: string; n: number; last: Date }>(sql`
    select s.query, s.locale, count(*)::int as n, max(s.created_at) as last
    from help_searches s
    where s.source = 'assistant' and s.results = 0 and s.created_at > now() - interval '30 days'
      and not exists (select 1 from sathi_answers a where a.locale = s.locale and a.norm = s.query)
    group by s.query, s.locale
    order by n desc, last desc
    limit ${limit}`);
  return [...rows].map((r) => ({ ...r, last: new Date(r.last) }));
}

/** Create or change an answer by hand (source becomes "admin"). Returns its id. */
export async function saveLearned(id: string | null, v: { locale: Lang; question: string; answers: string[]; keywords: string[]; kind: "help" | "study"; status: "live" | "hidden" }, by: string): Promise<string> {
  const values = { ...v, question: v.question.trim(), norm: normalize(v.question), source: "admin" as const, editedBy: by, updatedAt: new Date() };
  let out: string;
  if (id) {
    await db.update(sathiAnswers).set(values).where(eq(sathiAnswers.id, id));
    out = id;
  } else {
    const [row] = await db.insert(sathiAnswers).values(values).returning({ id: sathiAnswers.id });
    out = row!.id;
  }
  forgetLearned();
  return out;
}

export async function setLearnedStatus(id: string, status: "live" | "hidden", by: string) {
  await db.update(sathiAnswers).set({ status, editedBy: by, updatedAt: new Date() }).where(eq(sathiAnswers.id, id));
  forgetLearned();
}

export async function deleteLearned(id: string) {
  await db.delete(sathiAnswers).where(eq(sathiAnswers.id, id));
  forgetLearned();
}

import "server-only";

import { and, arrayOverlaps, eq, getTableColumns, gt, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { articles, courseLessons, dishaWorking, sathiAnswers } from "@/lib/db/schema";
import { forget, memo } from "@/lib/memo";

import { numbersIn as numbersOf } from "@/lib/ai/contract";
import { unsigned } from "@/lib/ict/tutor-rules";
import { textHash } from "@/lib/notes/summary-rules";

import { meaningfulTerms, stripPersonal, type Lang } from "./agent-core";
import { liveConfig } from "./config";
import { finished, followKey, keepable, keysOf, normOf, readRule, sameQuestion, sumKey, sumsRight, withRule } from "./same";
import { normalize, search, type HelpDoc } from "./search";

/*
 * Disha's learned answers (table sathi_answers): what AI answered once is answered from here for ever after,
 * whoever asks, with no AI and no credits. Editors correct or add answers in Admin → Disha answers.
 *
 * Two levels of trust. A new AI answer has passed the checks in code (`fit`): it is given to the very same
 * question only. Asked again, it goes for a second check (lib/help/second-check, in a batch at half the price);
 * passed, it also answers the question put in other words. What an editor wrote counts as checked.
 * Who asked is never kept. How two questions are compared: lib/help/same.
 */

type Row = typeof sathiAnswers.$inferSelect;
export type LearnedHit = { id: string; text: string; question: string; human: boolean; sources: { title: string; path: string }[]; /** Which way of telling it: simple, points:5 … */ form?: string; /** Worked out here from the rule kept with it. */ worked?: boolean };

const KEY = "sathi:learned:";
const notOver = () => or(isNull(sathiAnswers.expiresAt), gt(sathiAnswers.expiresAt, new Date()));
const usable = (lang: Lang) => and(eq(sathiAnswers.locale, lang), eq(sathiAnswers.status, "live"), isNull(sathiAnswers.trashedAt), notOver());

/** What an editor wrote also has words that should find it; there are few of these (kept per isolate for two minutes). */
type Written = Pick<Row, "id" | "question" | "aliases" | "keywords" | "answers">;
const written = (lang: Lang): Promise<Written[]> =>
  memo(`${KEY}${lang}`, 2 * 60_000, () =>
    db
      .select({ id: sathiAnswers.id, question: sathiAnswers.question, aliases: sathiAnswers.aliases, keywords: sathiAnswers.keywords, answers: sathiAnswers.answers })
      .from(sathiAnswers)
      .where(and(usable(lang), eq(sathiAnswers.source, "admin"), sql`${sathiAnswers.keywords} <> '{}'`))
      .limit(2000),
  );

const numbersIn = (s: string) => (s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).match(/\d+/g) ?? []).sort().join(",");

/** Every meaningful word of the stored question is in the new one. */
function coversKeyWords(message: string, stored: string): boolean {
  const need = meaningfulTerms(stored);
  if (!need.length) return false;
  const have = new Set(meaningfulTerms(message).map((t) => normalize(t)));
  return need.every((t) => have.has(normalize(t)));
}

/** An editor's answer found by its key words: only when the question itself is covered too. */
export function byKeywords(message: string, all: Written[]): Written | null {
  const digits = numbersIn(message);
  const docs: (HelpDoc & { entry: Written })[] = all.filter((e) => numbersIn(e.question) === digits).map((e) => ({ id: e.id, title: e.question, body: e.answers[0] ?? "", keywords: [...e.keywords, ...e.aliases], entry: e }));
  const top = search(message, docs, 1)[0];
  if (!top || top.score < 5) return null;
  return [top.doc.entry.question, ...top.doc.entry.aliases].some((q) => coversKeyWords(message, q)) ? top.doc.entry : null;
}

/** One version, chosen at random, so the same question doesn't always get the same words. */
export function pickVersion(answers: string[], rand = Math.random()): string | null {
  const ok = answers.map((a) => a.trim()).filter(Boolean);
  return ok.length ? ok[Math.min(ok.length - 1, Math.floor(rand * ok.length))]! : null;
}

/** May this reader have what was written from a paid lesson? */
export type May = (access: string) => Promise<boolean>;
const NOBODY: May = async () => false;

export type Asked = { message: string; lang: Lang; /** The question before it, for a follow-up. */ before?: string; may?: May; dry?: boolean };
type Found = { row: Row; how: "exact" | "close" | "sum" };

/** The kept answers that fit a message, read once: a correction by an editor, and the best of all. */
export async function keptFor(a: Asked): Promise<{ fixed: LearnedHit | null; hit: LearnedHit | null }> {
  const own = keysOf(a.message, a.lang);
  const follow = a.before ? followKey(a.before, a.message, a.lang) : null;
  const sum = sumKey(a.message, a.lang);
  const exact = new Set([...(a.before ? [] : own.slice(0, 1)), ...(follow ? [follow] : [])]);
  const near = a.before ? [] : own.slice(1);
  const keys = [...exact, ...near, ...(sum ? [sum.key] : [])];
  if (!keys.length) return { fixed: null, hit: null };
  const norm = normOf(a.message, a.lang);
  const [rows, words] = await Promise.all([
    db
      .select()
      .from(sathiAnswers)
      .where(and(usable(a.lang), or(arrayOverlaps(sathiAnswers.keys, keys), a.before ? undefined : eq(sathiAnswers.norm, norm))))
      .limit(12)
      .catch(() => [] as Row[]),
    a.before ? [] : written(a.lang).catch(() => [] as Written[]),
  ]);
  const found: Found[] = rows.flatMap((row): Found[] => {
    if ((!a.before && row.norm === norm) || row.keys.some((k) => exact.has(k))) return [{ row, how: "exact" }];
    if (row.checked && row.keys.some((k) => near.includes(k))) return [{ row, how: "close" }];
    return row.checked && row.rule && sum && row.keys.includes(sum.key) ? [{ row, how: "sum" }] : [];
  });
  const order = { exact: 0, close: 1, sum: 2 };
  found.sort((x, y) => Number(y.row.first) - Number(x.row.first) || order[x.how] - order[y.how] || y.row.checked - x.row.checked || y.row.uses - x.row.uses);
  const open: Found[] = [];
  for (const f of found) if (!f.row.access || (await (a.may ?? NOBODY)(f.row.access).catch(() => false))) open.push(f);
  if (!open.length) {
    const w = byKeywords(a.message, words);
    const [row] = w ? await db.select().from(sathiAnswers).where(and(usable(a.lang), eq(sathiAnswers.id, w.id))) : [];
    if (row && !row.access) open.push({ row, how: "close" });
  }
  const first = open.find((f) => f.row.first);
  return { fixed: first ? hitOf(first, a, sum?.numbers) : null, hit: open[0] ? hitOf(open[0], a, sum?.numbers) : null };
}

function hitOf({ row, how }: Found, a: Asked, numbers?: number[]): LearnedHit | null {
  const text = how === "sum" ? withRule(row.rule!, numbers!, a.lang) : pickVersion(row.answers);
  if (!text && !row.human) return null;
  return { id: row.id, text: tidy(text ?? "", a.message), question: row.question, human: row.human, sources: row.sources, ...(how === "sum" && { worked: true }) };
}
const tidy = (text: string, asked: string) => unsigned(text, asked).replace(/আমি সাথী/g, "আমি দিশা").replace(/\bSathi\b/g, "Disha");

/** A question with a small slip of the pen, against the checked answers whose words look alike. Asked only before an AI call. */
export async function nearlyKept(a: Asked): Promise<LearnedHit | null> {
  const norm = normOf(a.message, a.lang);
  if (a.before || norm.length < 8 || norm.length > 200) return null;
  const like = sql<number>`similarity(${sathiAnswers.norm}, ${norm})`;
  const rows = await db.select().from(sathiAnswers).where(and(usable(a.lang), eq(sathiAnswers.checked, 1), isNull(sathiAnswers.access), sql`${like} > 0.45`)).orderBy(sql`${like} desc`).limit(5).catch(() => [] as Row[]);
  const row = rows.find((r) => [r.question, ...r.aliases].some((q) => sameQuestion(q, a.message, a.lang)));
  return row ? hitOf({ row, how: "close" }, a) : null;
}

/** Counted in the background. The second time an unchecked answer is asked for, it goes for its second check. */
export function countUse(id: string) {
  void db
    .update(sathiAnswers)
    .set({ uses: sql`${sathiAnswers.uses} + 1`, checking: sql`case when ${sathiAnswers.checked} = 0 and ${sathiAnswers.checking} is null then 'want' else ${sathiAnswers.checking} end` })
    .where(eq(sathiAnswers.id, id))
    .catch(() => {});
}

/** The same answer told another way, and the answer itself to tell it from. Null when it isn't there for this reader. */
export async function keptForm(id: string, form: string, may: May = NOBODY): Promise<{ question: string; answer: string; told: string | null; sources: Row["sources"]; checked: boolean } | null> {
  const [row] = await db.select().from(sathiAnswers).where(and(eq(sathiAnswers.id, id), eq(sathiAnswers.status, "live"), isNull(sathiAnswers.trashedAt), notOver()));
  if (!row || row.human || !row.answers[0] || (row.access && !(await may(row.access).catch(() => false)))) return null;
  return { question: row.question, answer: row.answers[0], told: row.forms[form] ?? null, sources: row.sources, checked: row.checked > 0 };
}

/** Keep another way of telling an answer. Written from the kept answer itself, never from what a browser sent. */
export async function rememberForm(id: string, form: string, text: string): Promise<void> {
  if (!finished(text) || !sumsRight(text) || form.length > 20) return;
  await db
    .update(sathiAnswers)
    .set({ forms: sql`${sathiAnswers.forms} || ${JSON.stringify({ [form]: text })}::jsonb` })
    .where(and(eq(sathiAnswers.id, id), sql`not (${sathiAnswers.forms} ? ${form})`));
}

/** Prices, plans and credits change: Disha reads them from the database each time, never from a kept answer. */
export const changesOften = (question: string) => /দাম|মূল্য|প্ল্যান|ক্রেডিট|সাবস্ক্রিপশন|ট্রায়াল|কত টাকা|\b(price|pricing|plan|credits?|subscription|trial|cost)\b/i.test(question);
/** What is true today only: who holds an office, a rate, a date to come. */
const TODAY = /বর্তমান|এখনকার|সর্বশেষ|সাম্প্রতিক|এ বছর|এবছর|আজকের|\b(current(ly)?|latest|now|today|this year|recent)\b|প্রধানমন্ত্রী কে|রাষ্ট্রপতি কে|উপদেষ্টা কে/i;

export type NewAnswer = {
  lang: Lang;
  /** The question in full, standing on its own, as anybody might ask it. */
  question: string;
  /** What the person wrote, when that is the question itself. */
  asked?: string;
  /** For a follow-up: the question before it, and the follow-up. */
  follow?: { before: string; message: string };
  /** Other ways of asking it, written by the AI in the same reply. */
  asks?: string[];
  answers: string[];
  kind: "help" | "study";
  provider?: string | null;
  model?: string | null;
  rule?: string;
  basis?: string[];
  sources?: Row["sources"];
  access?: string | null;
  /** The answer won't be true for ever. */
  changes?: boolean;
  /** The text the answer had to keep to (step 3): its numbers must come from there. */
  from?: string;
};

/** The checks in code before an answer is kept: general, finished, its sums right, its numbers from its sources. */
export function fit(v: NewAnswer): string | null {
  const text = v.answers[0]?.trim() ?? "";
  if (!keepable(v.question, text)) return "not for everybody";
  if (v.kind === "help" && changesOften(v.question)) return "changes often";
  if (!v.answers.every(finished)) return "not finished";
  if (!v.answers.every(sumsRight)) return "a sum is wrong";
  if (v.from) {
    const known = numbersOf(`${v.from}\n${v.question}`);
    if ([...numbersOf(text)].some((n) => Number(n) > 10 && !known.has(n))) return "a number from nowhere";
  }
  return null;
}

const MONTH = 30 * 86_400_000;
/** Keep a new AI answer. Returns its id, or null when it isn't one to keep. */
export async function rememberAnswer(v: NewAnswer): Promise<string | null> {
  const question = stripPersonal(v.question).trim().slice(0, 700);
  const answers = [...new Set(v.answers.map((a) => a.trim()).filter(Boolean))].slice(0, 5);
  if (!answers.length || fit({ ...v, question, answers })) return null;
  const norm = normOf(question, v.lang);
  // Only what stands on its own finds it later: the AI's other wordings, too, must ask the same kind of thing.
  const aliases = [...new Set((v.asks ?? []).map((q) => stripPersonal(q).trim().slice(0, 200)).filter((q) => keepable(q, answers[0]!) && numbersIn(q) === numbersIn(question) && normOf(q, v.lang) !== norm))].slice(0, 8);
  const rule = v.rule ? readRule(v.rule, question, answers[0]!, v.lang) : null;
  const keys = [
    ...keysOf(question, v.lang),
    ...(v.asked && keepable(v.asked, answers[0]!) && numbersIn(v.asked) === numbersIn(question) ? keysOf(v.asked, v.lang) : []),
    ...(v.follow ? [followKey(v.follow.before, v.follow.message, v.lang)] : []),
    ...aliases.flatMap((q) => keysOf(q, v.lang).slice(1)),
    ...(rule ? [sumKey(question, v.lang)!.key] : []),
  ];
  const { learn } = (await liveConfig()).settings;
  const values = {
    locale: v.lang, question, norm, aliases, answers, rule, kind: v.kind, source: "ai", keys: [...new Set(keys)],
    /** The owner may want to read new answers first (Admin → Disha settings). */
    status: learn === "approve" ? "pending" : "live",
    provider: v.provider ?? null, model: v.model ?? null, basis: v.basis ?? [], sources: v.sources ?? [], access: v.access ?? null,
    expiresAt: v.changes || TODAY.test(question) ? new Date(Date.now() + MONTH) : v.kind === "help" ? new Date(Date.now() + 3 * MONTH) : null,
  };
  const gone = sql`(${sathiAnswers.expiresAt} is not null and ${sathiAnswers.expiresAt} <= now())`;
  const [row] = await db
    .insert(sathiAnswers)
    .values(values)
    .onConflictDoUpdate({
      target: [sathiAnswers.locale, sathiAnswers.norm],
      // The same question in other words finds it too; an answer that is out of date is replaced.
      set: {
        keys: sql`(select array_agg(distinct k) from unnest(${sathiAnswers.keys} || excluded.keys) k)`,
        answers: sql`case when ${gone} then excluded.answers else ${sathiAnswers.answers} end`,
        forms: sql`case when ${gone} then '{}'::jsonb else ${sathiAnswers.forms} end`,
        checked: sql`case when ${gone} then 0 else ${sathiAnswers.checked} end`,
        expiresAt: sql`case when ${gone} then excluded.expires_at else ${sathiAnswers.expiresAt} end`,
      },
      setWhere: and(eq(sathiAnswers.status, "live"), isNull(sathiAnswers.trashedAt), sql`${sathiAnswers.access} is not distinct from excluded.access`),
    })
    .returning({ id: sathiAnswers.id });
  return row?.id ?? null;
}

/** A lesson as a source ("ict:ch3/x", "lesson:<id>"), with a mark of its text, by which a change is seen. */
export const markedRef = (ref: string, text: string) => `${ref}@${textHash(text, "bn").slice(0, 8)}`;
/** Answers whose source text changed since are checked again; until then only the very same question gets them (the 3-hourly cron). */
export async function basisUpkeep(ictText: (key: string) => string | null): Promise<number> {
  const again = { checked: 0, checking: "want" as const, updatedAt: new Date() };
  const ai = and(eq(sathiAnswers.source, "ai"), eq(sathiAnswers.status, "live"), isNull(sathiAnswers.trashedAt));
  const changed = await db
    .update(sathiAnswers)
    .set(again)
    .where(
      and(
        ai,
        sql`exists (select 1 from unnest(${sathiAnswers.basis}) b where b like 'article:%' and exists (select 1 from ${articles} a where a.id::text = substr(b, 9) and a.updated_at > ${sathiAnswers.updatedAt}))`,
      ),
    )
    .returning({ id: sathiAnswers.id });
  let n = changed.length;
  const refs = await db.execute<{ ref: string }>(sql`select distinct b ref from ${sathiAnswers}, unnest(${sathiAnswers.basis}) b where (b like 'ict:%' or b like 'lesson:%') and ${ai}`);
  const ids = [...refs].flatMap(({ ref }) => (ref.startsWith("lesson:") ? [ref.slice(7).split("@")[0]!] : []));
  const bodies = new Map(ids.length ? (await db.select({ id: courseLessons.id, body: courseLessons.body }).from(courseLessons).where(inArray(courseLessons.id, ids))).map((l) => [l.id, l.body]) : []);
  for (const { ref } of refs) {
    const bare = ref.split("@")[0]!;
    const text = bare.startsWith("ict:") ? ictText(bare.slice(4)) : (bodies.get(bare.slice(7)) ?? null);
    const now = text === null ? null : markedRef(bare, text);
    if (now === ref) continue;
    const rows = await db
      .update(sathiAnswers)
      .set({ ...again, basis: now ? sql`array_replace(${sathiAnswers.basis}, ${ref}, ${now})` : sql`array_remove(${sathiAnswers.basis}, ${ref})` })
      .where(and(ai, sql`${sathiAnswers.basis} @> array[${ref}]`))
      .returning({ id: sathiAnswers.id });
    n += rows.length;
  }
  return n;
}

/** Rows from before keys existed get theirs (the 3-hourly cron). */
export async function keysUpkeep(): Promise<number> {
  const rows = await db.select().from(sathiAnswers).where(and(sql`${sathiAnswers.keys} = '{}'`, isNull(sathiAnswers.trashedAt))).limit(300);
  for (const r of rows) await db.update(sathiAnswers).set({ keys: keysFor(r), ...(r.source === "admin" && { checked: 1 }) }).where(eq(sathiAnswers.id, r.id));
  return rows.length;
}
const keysFor = (r: { locale: string; question: string; aliases?: string[] }) => {
  const lang = r.locale as Lang;
  const keys = [...new Set([r.question, ...(r.aliases ?? [])].flatMap((q) => keysOf(q, lang)))];
  // Never empty: an empty list means "not done yet".
  return keys.length ? keys : ["-"];
};

/** One caller works on a new question; the others are told to wait. True = it's yours. */
export async function claimQuestion(key: string, seconds = 45): Promise<boolean> {
  const until = new Date(Date.now() + seconds * 1000);
  const got = await db
    .insert(dishaWorking)
    .values({ key, until })
    .onConflictDoUpdate({ target: dishaWorking.key, set: { until }, setWhere: lt(dishaWorking.until, new Date()) })
    .returning({ key: dishaWorking.key })
    .catch(() => [{ key }]);
  return got.length > 0;
}
export const releaseQuestion = (key: string) => db.delete(dishaWorking).where(or(eq(dishaWorking.key, key), lt(dishaWorking.until, new Date(Date.now() - 3_600_000)))).catch(() => {});

/** After an edit: this isolate reads the editors' answers again (others within two minutes). */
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
  // Written by a person: checked, and what was told another way was about the old words.
  const values = { ...v, question: v.question.trim(), norm: normOf(v.question, v.locale as Lang), source: "admin" as const, keys: keysFor(v), checked: 1, checking: null, forms: {}, rule: null, editedBy: by, updatedAt: new Date() };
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
    .where(and(eq(sathiAnswers.locale, locale), eq(sathiAnswers.norm, normOf(question, locale as Lang)), kept))
    .limit(1);
  return row ?? null;
}

export async function setLearnedStatus(id: string, status: LearnedStatus, by: string) {
  // Put in use by a person who read it: that is the second check.
  await db.update(sathiAnswers).set({ status, checking: null, ...(status === "live" && { checked: 1 }), editedBy: by, updatedAt: new Date() }).where(eq(sathiAnswers.id, id));
  forgetLearned();
}

/** Two entries for one question become one: `from`'s wording finds `into`, and `from` goes to the bin. */
export async function mergeLearned(into: string, from: string, by: string): Promise<boolean> {
  const [a, b] = await Promise.all([getLearned(into), getLearned(from)]);
  if (!a || !b || a.id === b.id || a.locale !== b.locale) return false;
  await db
    .update(sathiAnswers)
    .set({ aliases: [...new Set([...a.aliases, b.question, ...b.aliases])].slice(0, 30), keywords: [...new Set([...a.keywords, ...b.keywords])].slice(0, 30), keys: [...new Set([...keysFor(a), ...keysFor(b), ...a.keys, ...b.keys])], editedBy: by, updatedAt: new Date() })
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
  await db.update(sathiAnswers).set({ trashedAt: null, trashedBy: null, norm: normOf(row.question, row.locale as Lang) }).where(eq(sathiAnswers.id, id));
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

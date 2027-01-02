import "server-only";

import { and, desc, eq, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";

import { embed } from "@/lib/ai";
import { db } from "@/lib/db";
import { questionOptions, questions, questionVectors } from "@/lib/db/schema";

import { hashOf, meaningReady } from "./index";
import { MEANING_MODEL, onlyStatements, questionText, SAME_QUESTION, sameAnswer, vectorText } from "./rules";

/*
 * The question bank by meaning: "more like this one" beside a wrong answer, and "perhaps the bank has this
 * already" while a teacher writes. Numbers only; who may see a question is asked where it is used.
 */

const TOGETHER = 20;

/** Turn new and changed questions into numbers (the same words never twice). Parts of a question go with it. */
export async function syncQuestions(max = 200): Promise<number> {
  if (!(await meaningReady())) return 0;
  let done = 0;
  while (done < max) {
    const rows = await db
      .select({ id: questions.id, stem: questions.stem, at: questions.updatedAt, had: questionVectors.contentHash, model: questionVectors.model })
      .from(questions)
      .leftJoin(questionVectors, eq(questionVectors.questionId, questions.id))
      .where(and(isNull(questions.parentId), ne(questions.status, "rejected"), or(isNull(questionVectors.questionId), lt(questionVectors.updatedAt, sql`date_trunc('milliseconds', ${questions.updatedAt})`), ne(questionVectors.model, MEANING_MODEL))))
      .orderBy(desc(questions.updatedAt))
      .limit(TOGETHER);
    if (!rows.length) break;
    const opts = await db
      .select({ q: questionOptions.questionId, text: questionOptions.text })
      .from(questionOptions)
      .where(inArray(questionOptions.questionId, rows.map((r) => r.id)))
      .orderBy(questionOptions.sort);
    const list = rows
      .map((r) => ({ ...r, text: questionText(r.stem, opts.filter((o) => o.q === r.id).map((o) => o.text)) }))
      .map((r) => ({ ...r, now: hashOf(r.text) }));
    const same = list.filter((r) => r.had === r.now && r.model === MEANING_MODEL);
    for (const r of same) await db.update(questionVectors).set({ updatedAt: r.at }).where(eq(questionVectors.questionId, r.id));
    const fresh = list.filter((r) => !same.includes(r));
    if (fresh.length) {
      const vectors = await embed(fresh.map((r) => r.text), 30_000);
      if (!vectors) break;
      await db
        .insert(questionVectors)
        .values(fresh.map((r, i) => ({ questionId: r.id, model: MEANING_MODEL, contentHash: r.now, v: vectors[i]!, updatedAt: r.at })))
        .onConflictDoUpdate({ target: questionVectors.questionId, set: { model: MEANING_MODEL, contentHash: sql`excluded.content_hash`, v: sql`excluded.v`, updatedAt: sql`excluded.updated_at` } });
    }
    done += rows.length;
  }
  return done;
}

const nothing = (err: unknown) => {
  console.warn("[meaning]", err instanceof Error ? err.message : err);
  return [];
};

/** Questions of the same subject nearest to this one, nearest first. Only ids: the caller decides what may be asked. */
export async function questionsLike(id: string, limit = 60): Promise<string[]> {
  if (!(await meaningReady())) return [];
  const rows = await db
    .execute<{ id: string }>(
      sql`select q.id from question_vectors v join questions q on q.id = v.question_id
          cross join (select me.question_id, me.v, m.subject_id, m.language from question_vectors me join questions m on m.id = me.question_id where me.question_id = coalesce((select parent_id from questions where id = ${id}), ${id})) me
          where q.id <> me.question_id and q.status = 'active' and q.subject_id = me.subject_id and q.language = me.language and v.model = ${MEANING_MODEL}
          order by v.v <=> me.v limit ${limit}`,
    )
    .catch(nothing);
  return [...rows].map((r) => r.id);
}

/** The right options of each question, or the first answers it takes. */
async function rightAnswers(ids: string[]): Promise<Map<string, string[]>> {
  if (!ids.length) return new Map();
  const list = sql.join(ids.map((id) => sql`${id}::uuid`), sql`, `);
  const rows = await db.execute<{ id: string; text: string }>(sql`
    select question_id::text as id, text from question_options where is_correct and question_id in (${list})
    union all select question_id::text, accepted->>0 from answer_keys where accepted->>0 is not null and question_id in (${list})`);
  const out = new Map<string, string[]>();
  for (const r of rows) out.set(r.id, [...(out.get(r.id) ?? []), r.text]);
  return out;
}

export type Same = { id: string; stem: string; status: string; similarity: number };

/**
 * Questions that seem to ask the same thing in other words: near, and with the same right answer (`right`).
 * Advice only: nothing is merged or left out because of it.
 */
export async function sameQuestions(q: { id?: string; stem: string; options: string[]; right: string[]; subjectId?: string | null }, not: string[] = []): Promise<Same[]> {
  if (!q.right.length || onlyStatements(q.right.join(" ")) || !(await meaningReady())) return [];
  const v = (await embed([questionText(q.stem, q.options)], 2_500).catch(() => null))?.[0];
  if (!v) return [];
  const far = sql`${questionVectors.v} <=> ${vectorText(v)}::vector`;
  const rows = await db
    .select({ id: questions.id, stem: questions.stem, status: questions.status, similarity: sql<number>`(1 - (${far}))::float8` })
    .from(questionVectors)
    .innerJoin(questions, eq(questions.id, questionVectors.questionId))
    .where(and(eq(questionVectors.model, MEANING_MODEL), q.id ? ne(questions.id, q.id) : undefined, q.subjectId ? eq(questions.subjectId, q.subjectId) : undefined))
    .orderBy(far)
    .limit(20 + not.length)
    .catch(nothing);
  const near = rows.filter((r) => r.similarity >= SAME_QUESTION && !not.includes(r.id));
  const right = await rightAnswers(near.map((r) => r.id)).catch(() => new Map<string, string[]>());
  return near.filter((r) => sameAnswer(q.right, right.get(r.id) ?? [])).slice(0, 3);
}

export type SamePair = { a: string; b: string; a_stem: string; b_stem: string; a_status: string; b_status: string; sim: number; right: string };

/** The same over the whole bank, for the page of duplicates: only questions with one right answer in common are compared. */
export async function samePairs(limit = 100): Promise<SamePair[]> {
  if (!(await meaningReady())) return [];
  const rows = await db
    .execute<SamePair & { b_right: string }>(
      sql`with r as materialized (
            select q.id, q.subject_id, q.language, q.status::text as status, q.stem, q.text_hash, v.v, o.text as answer,
              lower(regexp_replace(case when o.text like '%$%' then o.text else translate(o.text, '০১২৩৪৫৬৭৮৯', '0123456789') end, '[[:space:].,;:।-]+', '', 'g')) as said
            from questions q join question_vectors v on v.question_id = q.id and v.model = ${MEANING_MODEL}
            join lateral (select min(text) as text from question_options where question_id = q.id and is_correct having count(*) = 1) o on true
            where q.parent_id is null and q.status not in ('rejected', 'retired'))
          select a.id::text as a, b.id::text as b, left(a.stem, 300) as a_stem, left(b.stem, 300) as b_stem, a.status as a_status, b.status as b_status,
            a.answer as right, b.answer as b_right, (1 - (a.v <=> b.v))::float8 as sim
          from r a join r b on a.id < b.id and a.said = b.said and a.subject_id is not distinct from b.subject_id and a.language = b.language
          where a.said <> '' and (a.text_hash is null or a.text_hash is distinct from b.text_hash) and (a.v <=> b.v) <= ${1 - SAME_QUESTION}
          order by sim desc limit ${limit * 2}`,
    )
    .catch(nothing);
  return [...rows].filter((r) => sameAnswer([r.right], [r.b_right])).slice(0, limit);
}

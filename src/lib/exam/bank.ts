import "server-only";

import { and, asc, desc, eq, inArray, isNull, ne, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { answerKeys, questionOptions, questionRevisions, questions, questionSources, reports, rubrics, users, type QuestionSnapshot } from "@/lib/db/schema";

import { questionHash } from "./dedupe";

/*
 * Question bank housekeeping (docs/QUESTION_BANK.md, P2): duplicates, edit history, sources and reader reports.
 */

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Conn = Tx | typeof db;

export type DuplicateHit = { id: string; stem: string; status: string; similarity: number; /** Other words, the same question (lib/meaning). */ byMeaning?: boolean };

/** Similarity (pg_trgm, 0–1) at which another question counts as a near duplicate. */
export const NEAR = 0.7;
/** Shorter stems ("জাতীয় ফল কোনটি?") are too alike by letters alone; they are only checked for exact copies. */
export const NEAR_MIN_LENGTH = 20;

/**
 * Questions that look like this one: the same hash (exact) or a similar stem (near, same subject when known).
 * Parts of creative / comprehension questions are not compared.
 */
export async function findDuplicates(q: { id?: string; stem: string; options: string[]; subjectId?: string | null }, conn: Conn = db) {
  const hash = await questionHash(q.stem, q.options);
  const notSelf = q.id ? ne(questions.id, q.id) : undefined;
  const exact = hash
    ? await conn
        .select({ id: questions.id, stem: questions.stem, status: questions.status })
        .from(questions)
        .where(and(eq(questions.textHash, hash), isNull(questions.parentId), notSelf))
        .limit(5)
    : [];
  const text = q.stem.trim().slice(0, 2000);
  const where: SQL[] = [isNull(questions.parentId), sql`${questions.stem} % ${text}`, sql`similarity(${questions.stem}, ${text}) >= ${NEAR}`];
  if (notSelf) where.push(notSelf);
  if (q.subjectId) where.push(eq(questions.subjectId, q.subjectId));
  if (exact.length) where.push(sql`${questions.id} not in (${sql.join(exact.map((e) => sql`${e.id}::uuid`), sql`, `)})`);
  const near = text.length >= NEAR_MIN_LENGTH
    ? await conn
        .select({ id: questions.id, stem: questions.stem, status: questions.status, similarity: sql<number>`similarity(${questions.stem}, ${text})::float` })
        .from(questions)
        .where(and(...where))
        .orderBy(sql`similarity(${questions.stem}, ${text}) desc`)
        .limit(5)
    : [];
  return { hash, exact: exact.map((e) => ({ ...e, similarity: 1 })) as DuplicateHit[], near: near as DuplicateHit[] };
}

/** The question as it is now, for the history (options, answer key, rubric version, parts). */
export async function snapshotQuestion(conn: Conn, id: string): Promise<QuestionSnapshot | null> {
  const [q] = await conn.select().from(questions).where(eq(questions.id, id));
  if (!q) return null;
  const parts = await conn.select().from(questions).where(eq(questions.parentId, id)).orderBy(asc(questions.sort));
  const ids = [id, ...parts.map((p) => p.id)];
  const [opts, keys, [rub]] = await Promise.all([
    conn.select().from(questionOptions).where(inArray(questionOptions.questionId, ids)).orderBy(asc(questionOptions.sort)),
    conn.select().from(answerKeys).where(inArray(answerKeys.questionId, ids)),
    conn.select({ v: rubrics.version }).from(rubrics).where(eq(rubrics.questionId, id)).orderBy(desc(rubrics.version)).limit(1),
  ]);
  const keyOf = (qid: string) => {
    const k = keys.find((x) => x.questionId === qid);
    if (!k) return null;
    const { questionId: _omit, ...rest } = k;
    void _omit;
    return rest as Record<string, unknown>;
  };
  const { textHash: _h, ...row } = q;
  void _h;
  return {
    question: row as unknown as Record<string, unknown>,
    options: opts.filter((o) => o.questionId === id).map((o) => ({ text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey })),
    key: keyOf(id),
    rubricVersion: rub?.v ?? null,
    parts: parts.map((p) => {
      const po = opts.filter((o) => o.questionId === p.id).map((o) => ({ text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey }));
      return { partLabel: p.partLabel, type: p.type, stem: p.stem, marks: p.marks, key: keyOf(p.id), ...(po.length ? { options: po } : {}), ...(p.display ? { display: p.display } : {}) };
    }),
  };
}

/** Keep the version before an edit. */
export async function saveRevision(tx: Tx, id: string, userId: string, reason?: string | null) {
  const snap = await snapshotQuestion(tx, id);
  if (!snap) return;
  const [last] = await tx.select({ v: sql<number>`coalesce(max(${questionRevisions.version}), 0)::int` }).from(questionRevisions).where(eq(questionRevisions.questionId, id));
  await tx.insert(questionRevisions).values({ questionId: id, version: (last?.v ?? 0) + 1, snapshot: snap, changedBy: userId, reason: reason?.trim().slice(0, 300) || null });
}

/** Recompute the duplicate hash of one question from what is stored. */
export async function refreshHash(conn: Conn, id: string) {
  const [q] = await conn.select({ stem: questions.stem }).from(questions).where(eq(questions.id, id));
  if (!q) return;
  const opts = await conn.select({ text: questionOptions.text }).from(questionOptions).where(eq(questionOptions.questionId, id));
  await conn.update(questions).set({ textHash: await questionHash(q.stem, opts.map((o) => o.text)) }).where(eq(questions.id, id));
}

/** Questions saved before hashes existed get one (a batch per call). Returns how many were filled. */
export async function fillMissingHashes(limit = 500) {
  const rows = await db.select({ id: questions.id, stem: questions.stem }).from(questions).where(and(isNull(questions.textHash), isNull(questions.parentId))).limit(limit);
  if (!rows.length) return 0;
  const opts = await db.select({ q: questionOptions.questionId, text: questionOptions.text }).from(questionOptions).where(inArray(questionOptions.questionId, rows.map((r) => r.id)));
  const of = Map.groupBy(opts, (o) => o.q);
  // An empty stem gets "" so it isn't picked up again.
  const made = await Promise.all(rows.map(async (r) => ({ id: r.id, hash: (await questionHash(r.stem, (of.get(r.id) ?? []).map((o) => o.text))) ?? "" })));
  // In one go: a thousand single writes kept the page waiting for 20 seconds.
  await db.execute(sql`update questions q set text_hash = v.hash from jsonb_to_recordset(${JSON.stringify(made)}::jsonb) as v(id uuid, hash text) where q.id = v.id`);
  return rows.length;
}

/** For the duplicates page: groups of exact copies and pairs of similar questions (same subject). */
export async function duplicateReport(limit = 100) {
  const groups = await db.execute<{ hash: string; ids: string[]; stems: string[]; statuses: string[] }>(sql`
    select text_hash as hash, array_agg(id::text order by created_at) as ids, array_agg(left(stem, 300) order by created_at) as stems,
      array_agg(status::text order by created_at) as statuses
    from questions
    where parent_id is null and text_hash is not null and text_hash <> '' and status <> 'rejected'
    group by text_hash having count(*) > 1
    order by count(*) desc limit ${limit}`);
  // `%` looks at everything 30% alike unless told better: with our own limit the index leaves far fewer pairs to compare.
  const pairs = await db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('pg_trgm.similarity_threshold', ${String(NEAR)}, true)`);
    return tx.execute<{ a: string; b: string; a_stem: string; b_stem: string; a_status: string; b_status: string; sim: number }>(sql`
    select a.id::text as a, b.id::text as b, left(a.stem, 300) as a_stem, left(b.stem, 300) as b_stem,
      a.status::text as a_status, b.status::text as b_status, similarity(a.stem, b.stem)::float as sim
    from questions a
    join questions b on a.id < b.id and a.stem % b.stem and a.subject_id is not distinct from b.subject_id
    where a.parent_id is null and b.parent_id is null and a.status not in ('rejected', 'retired') and b.status not in ('rejected', 'retired')
      and length(a.stem) >= ${NEAR_MIN_LENGTH} and length(b.stem) >= ${NEAR_MIN_LENGTH}
      and a.text_hash is distinct from b.text_hash and similarity(a.stem, b.stem) >= ${NEAR}
    order by sim desc limit ${limit}`);
  });
  return { groups: [...groups], pairs: [...pairs] };
}

/** Edit history, newest first. */
export async function revisionsOf(id: string) {
  return db
    .select({ id: questionRevisions.id, version: questionRevisions.version, snapshot: questionRevisions.snapshot, reason: questionRevisions.reason, createdAt: questionRevisions.createdAt, by: users.name })
    .from(questionRevisions)
    .leftJoin(users, eq(users.id, questionRevisions.changedBy))
    .where(eq(questionRevisions.questionId, id))
    .orderBy(desc(questionRevisions.version))
    .limit(50);
}

export async function sourcesOf(id: string) {
  return db
    .select({
      id: questionSources.id,
      kind: questionSources.kind,
      authority: questionSources.authority,
      exam: questionSources.exam,
      year: questionSources.year,
      paperRef: questionSources.paperRef,
      fileKey: questionSources.fileKey,
      page: questionSources.page,
      note: questionSources.note,
      verifiedAt: questionSources.verifiedAt,
      verifiedBy: users.name,
    })
    .from(questionSources)
    .leftJoin(users, eq(users.id, questionSources.verifiedBy))
    .where(eq(questionSources.questionId, id))
    .orderBy(asc(questionSources.createdAt));
}

/** Readers' open "something is wrong with this question" reports. */
export async function openReportsOf(id: string) {
  return db
    .select({ id: reports.id, reason: reports.reason, note: reports.note, status: reports.status, createdAt: reports.createdAt })
    .from(reports)
    .where(and(eq(reports.targetType, "question"), eq(reports.targetId, id), inArray(reports.status, ["open", "reviewing"])))
    .orderBy(desc(reports.createdAt))
    .limit(30);
}

/** Verified past-paper labels for questions shown with results ("ঢাকা বোর্ড · SSC 2023"). */
export async function verifiedPastPapers(ids: string[]) {
  if (!ids.length) return new Map<string, { authority: string | null; exam: string | null; year: number | null }>();
  const rows = await db
    .select({ q: questionSources.questionId, authority: questionSources.authority, exam: questionSources.exam, year: questionSources.year })
    .from(questionSources)
    .where(and(inArray(questionSources.questionId, ids), eq(questionSources.kind, "past_paper"), sql`${questionSources.verifiedAt} is not null`))
    .orderBy(desc(questionSources.year));
  const out = new Map<string, { authority: string | null; exam: string | null; year: number | null }>();
  for (const r of rows) if (!out.has(r.q)) out.set(r.q, { authority: r.authority, exam: r.exam, year: r.year });
  return out;
}

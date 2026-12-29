import { eq, like, max, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as s from "@/lib/db/schema";
import { boardSlug } from "@/lib/exam/boards";
import { questionHash } from "@/lib/exam/dedupe";
import { criteriaProblem, splitMarks } from "@/lib/grading/criteria";
import { childPath, defaultChildKind, type SyllabusKind } from "@/lib/syllabus/rules";

import type { Pack, Row } from "./schema";

/*
 * Writes a validated pack (./schema.ts) in one transaction. Takes the database as an argument so the
 * same code runs in the admin import (server action) and in `npm run db:seed -- content`.
 * A pack is imported once per version: its questions carry the source note "pack:<slug>" (version 1) or
 * "pack:<slug>@<version>"; importing the same version again changes nothing. A higher version replaces the
 * pack: the earlier questions are retired (never deleted — students may have answered them) and the earlier
 * exam is archived under another slug, so the new exam keeps the address. Syllabus nodes in `path` are found by name (English or Bangla, any case)
 * and made when missing.
 */

type DB = PostgresJsDatabase<typeof s>;
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

export type PackResult = { status: "imported" | "exists"; questions: number; answerable: number; examSlug: string | null; nodes: number };

export class PackError extends Error {}

export const packNote = (slug: string, version = 1) => (version > 1 ? `pack:${slug}@${version}` : `pack:${slug}`);

export async function packImported(db: DB, slug: string, version = 1): Promise<boolean> {
  const [row] = await db.select({ id: s.questionSources.id }).from(s.questionSources).where(eq(s.questionSources.note, packNote(slug, version))).limit(1);
  if (row) return true;
  if (version > 1) return false;
  const [exam] = await db.select({ id: s.exams.id }).from(s.exams).where(eq(s.exams.slug, slug)).limit(1);
  return !!exam;
}

const same = (a: string | null | undefined, b: string) => !!a && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Rows for several tables, collected first and written together (every statement is a trip to the database: thousands of them in a new one). */
export type QuestionBatch = {
  questions: (typeof s.questions.$inferInsert)[];
  options: (typeof s.questionOptions.$inferInsert)[];
  keys: (typeof s.answerKeys.$inferInsert)[];
  rubrics: (typeof s.rubrics.$inferInsert)[];
};
export const newBatch = (): QuestionBatch => ({ questions: [], options: [], keys: [], rubrics: [] });

/** Runs `write` for the rows, a few hundred at a time (a statement holds at most 65,535 values). */
export async function inPieces<T>(rows: T[], write: (piece: T[]) => PromiseLike<unknown>, size = 300): Promise<void> {
  for (let i = 0; i < rows.length; i += size) await write(rows.slice(i, i + size));
}

/** Questions first (a parent before its parts), then what hangs on them. */
export async function writeBatch(tx: Pick<Tx, "insert">, b: QuestionBatch): Promise<void> {
  await inPieces(b.questions, (x) => tx.insert(s.questions).values(x));
  await inPieces(b.options, (x) => tx.insert(s.questionOptions).values(x), 1000);
  await inPieces(b.keys, (x) => tx.insert(s.answerKeys).values(x), 1000);
  await inPieces(b.rubrics, (x) => tx.insert(s.rubrics).values(x));
}

type Node = { id: string; subjectId: string; parentId: string | null; path: string; kind: SyllabusKind; nameBn: string; nameEn: string | null; sort: number };
const NODE = { id: s.chapters.id, subjectId: s.chapters.subjectId, parentId: s.chapters.parentId, path: s.chapters.path, kind: s.chapters.kind, nameBn: s.chapters.nameBn, nameEn: s.chapters.nameEn, sort: s.chapters.sort };
/** What preparing a pack asks again and again. */
type PackLookups = { places: Map<string, { levelId: string; subjectId: string | null }>; nodes: Map<string, Node[]> };

/** Every "level" and "level/subject" with its ids. */
export async function levelPlaces(db: DB): Promise<PackLookups["places"]> {
  const rows = await db.select({ levelId: s.levels.id, level: s.levels.slug, subjectId: s.subjects.id, subject: s.subjects.slug }).from(s.levels).leftJoin(s.subjects, eq(s.subjects.levelId, s.levels.id));
  const out: PackLookups["places"] = new Map();
  for (const r of rows) {
    out.set(r.level, { levelId: r.levelId, subjectId: null });
    if (r.subject) out.set(`${r.level}/${r.subject}`, { levelId: r.levelId, subjectId: r.subjectId });
  }
  return out;
}

/** The syllabus node for a chain of names under a subject, made where missing (into `fresh`, written with the pack). */
async function nodeFor(tx: Tx, look: PackLookups, subjectId: string, names: string[], fresh: Node[]): Promise<string | null> {
  let all = look.nodes.get(subjectId);
  if (!all) {
    all = await tx
      .select(NODE)
      .from(s.chapters)
      .where(eq(s.chapters.subjectId, subjectId));
    look.nodes.set(subjectId, all);
  }
  let parent = null as Node | null;
  for (const name of names) {
    const under: string | null = parent?.id ?? null;
    const siblings: Node[] = all.filter((c) => c.parentId === under);
    let node: Node | undefined = siblings.find((c) => same(c.nameEn, name) || same(c.nameBn, name));
    if (!node) {
      const id = crypto.randomUUID();
      const kind: SyllabusKind = !parent && /paper|পত্র/i.test(name) ? "paper" : defaultChildKind(parent?.kind ?? null);
      node = { id, subjectId, parentId: under, path: childPath(parent?.path ?? null, id), kind, nameBn: name, nameEn: name, sort: siblings.reduce((m, c) => Math.max(m, c.sort), -1) + 1 };
      all.push(node);
      fresh.push(node);
    }
    parent = node;
  }
  return parent?.id ?? null;
}

async function addRow(
  to: QuestionBatch,
  r: Row,
  ctx: { levelId: string; subjectId: string; chapterId: string | null; language: string; status: "active" | "review"; negative: number; userId: string | null; board: string | null; year: number | null },
  parent?: { id: string; sort: number },
): Promise<string> {
  const objective = ["mcq_single", "mcq_multi", "true_false"].includes(r.type);
  const id = crypto.randomUUID();
  to.questions.push({
      id,
      // A part keeps none: only whole questions are compared.
      textHash: parent ? null : await questionHash(r.stem, r.options.map((o) => o.text)),
      parentId: parent?.id ?? null,
      partLabel: r.partLabel,
      sort: parent?.sort ?? 0,
      levelId: ctx.levelId,
      subjectId: ctx.subjectId,
      chapterId: ctx.chapterId,
      topic: r.topic,
      board: ctx.board,
      examYear: ctx.year,
      type: r.type,
      evaluation: r.evaluation,
      language: ctx.language,
      stem: r.stem,
      display: r.display,
      marks: r.marks,
      negativeMarks: objective ? ctx.negative : 0,
      difficulty: r.difficulty,
      explanation: r.explanation,
      status: ctx.status,
      createdBy: ctx.userId,
  });
  to.options.push(...r.options.map((o, i) => ({ questionId: id, text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey, sort: i })));
  if (r.key) to.keys.push({ questionId: id, accepted: r.key.accepted, numericValue: r.key.numericValue, tolerance: r.key.tolerance });
  if (r.rubric) {
    const criteria = splitMarks(r.marks, r.rubric.keyPoints, ctx.language);
    if (criteriaProblem(r, criteria)) throw new PackError(`Give "points" (what earns the marks): ${r.stem.slice(0, 60)}`);
    to.rubrics.push({ questionId: id, modelAnswer: r.rubric.modelAnswer, keyPoints: r.rubric.keyPoints, criteria, createdBy: ctx.userId });
  }
  for (const [i, p] of r.parts.entries()) await addRow(to, p, ctx, { id, sort: i });
  return id;
}

/** Everything a pack writes, put together before the first word goes to the database. */
type Ready = { pack: Pack; fresh: Node[]; batch: QuestionBatch; sources: (typeof s.questionSources.$inferInsert)[]; exam: typeof s.exams.$inferInsert | null; links: (typeof s.examQuestions.$inferInsert)[]; result: PackResult };

async function prepare(tx: Tx, look: PackLookups, pack: Pack, rows: Row[], userId: string | null): Promise<Ready> {
  const level = look.places.get(pack.level);
  if (!level) throw new PackError(`No level with slug "${pack.level}" (see Admin → Syllabus).`);
  const { levelId } = level;
  const subjectId = look.places.get(`${pack.level}/${pack.subject}`)?.subjectId;
  if (!subjectId) throw new PackError(`No subject "${pack.subject}" under level "${pack.level}" (see Admin → Syllabus).`);

  const status = pack.publish ? "active" : "review";
  const fresh: Node[] = [];
  const batch = newBatch();
  const packNode = pack.path.length ? await nodeFor(tx, look, subjectId, pack.path, fresh) : null;
  const nodes = new Map<string, string | null>();
  const ids: string[] = [];
  const past: Ready["sources"] = [];
  for (const r of rows) {
    let chapterId = packNode;
    if (r.path) {
      const k = r.path.join("\u0000");
      if (!nodes.has(k)) nodes.set(k, await nodeFor(tx, look, subjectId, r.path, fresh));
      chapterId = nodes.get(k) ?? null;
    }
    const from = r.board ?? pack.board;
    const boards = (from ?? []).filter((b) => b.name !== "none").map((b) => ({ name: boardSlug(b.name), year: b.year ?? null, exam: b.exam ?? null }));
    const id = await addRow(batch, r, { board: boards[0]?.name ?? null, year: boards[0]?.year ?? null, levelId, subjectId, chapterId, language: pack.language, status, negative: pack.exam?.negative ?? 0, userId });
    ids.push(id);
    for (const b of boards) past.push({ questionId: id, kind: "past_paper", authority: b.name, year: b.year, exam: b.exam, verifiedAt: new Date(), verifiedBy: userId, createdBy: userId });
  }
  const sources = [...ids.map((questionId) => ({ questionId, kind: pack.source, note: packNote(pack.slug, pack.version), exam: pack.title.slice(0, 120), createdBy: userId })), ...past];

  let exam: Ready["exam"] = null;
  const examId = crypto.randomUUID();
  if (pack.exam) {
    const draw = pack.exam.draw && pack.exam.draw < rows.length ? pack.exam.draw : null;
    const total = (rows.reduce((t, r) => t + r.marks, 0) * (draw ?? rows.length)) / rows.length;
    exam = {
      id: examId,
      slug: pack.slug,
      title: pack.exam.title ?? pack.title,
      description: pack.description ?? null,
      locale: pack.language,
      mode: "practice",
      status: pack.publish ? "open" : "draft",
      levelId,
      subjectId,
      chapterId: packNode,
      durationMinutes: pack.exam.minutes,
      passMarks: pack.exam.passPercent != null ? Math.round(total * pack.exam.passPercent) / 100 : null,
      // Board-style papers keep their order; passages always keep their parts together.
      shuffleQuestions: pack.exam.shuffle ?? false,
      shuffleOptions: true,
      guestAccess: pack.exam.guest ?? false,
      drawCount: draw,
      createdBy: userId,
    };
  }
  return { pack, fresh, batch, sources, exam, links: exam ? ids.map((questionId, sort) => ({ examId, questionId, sort })) : [], result: { status: "imported", questions: rows.length, answerable: answerableOf(rows), examSlug: exam ? pack.slug : null, nodes: fresh.length } };
}

async function writeReady(tx: Tx, all: Ready[]): Promise<void> {
  for (const r of all) if (r.pack.version > 1) await retireEarlier(tx, r.pack.slug);
  // A node's own parent stands before it.
  await inPieces(all.flatMap((r) => r.fresh), (x) => tx.insert(s.chapters).values(x));
  await writeBatch(tx, { questions: all.flatMap((r) => r.batch.questions), options: all.flatMap((r) => r.batch.options), keys: all.flatMap((r) => r.batch.keys), rubrics: all.flatMap((r) => r.batch.rubrics) });
  await inPieces(all.flatMap((r) => r.sources), (x) => tx.insert(s.questionSources).values(x), 1000);
  await inPieces(all.flatMap((r) => r.exam ?? []), (x) => tx.insert(s.exams).values(x));
  await inPieces(all.flatMap((r) => r.links), (x) => tx.insert(s.examQuestions).values(x), 1000);
}

const answerableOf = (rows: Row[]) => rows.reduce((n, r) => n + (r.parts.length || 1), 0);

export async function importPack(db: DB, pack: Pack, rows: Row[], userId: string | null): Promise<PackResult> {
  if (await packImported(db, pack.slug, pack.version)) return { status: "exists", questions: rows.length, answerable: answerableOf(rows), examSlug: null, nodes: 0 };
  const look = { places: await levelPlaces(db), nodes: new Map() };
  return db.transaction(async (tx) => {
    const ready = await prepare(tx, look, pack, rows, userId);
    await writeReady(tx, [ready]);
    return ready.result;
  });
}

/** Many packs at once (the content seed): those not in yet go in together, in a few statements. If that fails, one by one, so a broken pack stops only itself. */
export async function importPacks(db: DB, packs: { pack: Pack; rows: Row[] }[], userId: string | null, onError: (slug: string, err: unknown) => void): Promise<number> {
  const notes = new Set((await db.selectDistinct({ note: s.questionSources.note }).from(s.questionSources).where(like(s.questionSources.note, "pack:%"))).map((r) => r.note));
  let left = packs.filter((p) => !notes.has(packNote(p.pack.slug, p.pack.version)));
  if (!left.length) return 0;
  // Version 1 is also there when its exam is (packImported).
  const exams = new Set((await db.select({ slug: s.exams.slug }).from(s.exams)).map((e) => e.slug));
  left = left.filter((p) => p.pack.version > 1 || !exams.has(p.pack.slug));
  if (!left.length) return 0;
  // Two of the same name must see each other: not in one go.
  if (new Set(left.map((p) => p.pack.slug)).size === left.length) {
    try {
      const look: PackLookups = { places: await levelPlaces(db), nodes: new Map() };
      // The syllabus of all their subjects in one question.
      for (const p of look.places.values()) if (p.subjectId) look.nodes.set(p.subjectId, []);
      for (const n of await db.select(NODE).from(s.chapters)) look.nodes.get(n.subjectId)?.push(n);
      await db.transaction(async (tx) => {
        const all: Ready[] = [];
        for (const p of left) all.push(await prepare(tx, look, p.pack, p.rows, userId));
        await writeReady(tx, all);
      });
      return left.length;
    } catch (err) {
      console.warn(`  packs together: ${err instanceof Error ? err.message : err}; one by one`);
    }
  }
  let added = 0;
  for (const p of left) {
    try {
      if ((await importPack(db, p.pack, p.rows, userId)).status === "imported") added++;
    } catch (err) {
      onError(p.pack.slug, err);
    }
  }
  return added;
}

/** Before a newer version goes in: earlier versions' questions retired, the earlier exam archived under a new slug. */
async function retireEarlier(tx: Tx, slug: string) {
  const earlier = sql`(select question_id from question_sources where note = ${packNote(slug)} or note like ${`pack:${slug}@%`})`;
  await tx.update(s.questions).set({ status: "retired", updatedAt: new Date() }).where(sql`${s.questions.id} in ${earlier} or ${s.questions.parentId} in ${earlier}`);
  await tx
    .update(s.exams)
    .set({ slug: `${slug}-old-${Date.now().toString(36)}`, status: "archived", updatedAt: new Date() })
    .where(eq(s.exams.slug, slug));
}

/** Packs already in the database, newest first (for the import page). */
export async function recentPacks(db: DB, limit = 30) {
  return db
    .select({ note: s.questionSources.note, title: max(s.questionSources.exam), questions: sql<number>`count(*)::int`, at: max(s.questionSources.createdAt) })
    .from(s.questionSources)
    .where(sql`${s.questionSources.note} like 'pack:%'`)
    .groupBy(s.questionSources.note)
    .orderBy(sql`max(${s.questionSources.createdAt}) desc`)
    .limit(limit);
}

import { and, eq, isNull, max, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as s from "@/lib/db/schema";
import { boardSlug } from "@/lib/exam/boards";
import { questionHash } from "@/lib/exam/dedupe";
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

/** The syllabus node for a chain of names under a subject, made where missing. */
async function nodeFor(tx: Tx, subjectId: string, names: string[], made: { n: number }): Promise<string | null> {
  let parentId: string | null = null;
  let parentPath: string | null = null;
  let parentKind: SyllabusKind | null = null;
  for (const name of names) {
    const siblings: { id: string; path: string; kind: SyllabusKind; nameBn: string; nameEn: string | null; sort: number }[] = await tx
      .select({ id: s.chapters.id, path: s.chapters.path, kind: s.chapters.kind, nameBn: s.chapters.nameBn, nameEn: s.chapters.nameEn, sort: s.chapters.sort })
      .from(s.chapters)
      .where(and(eq(s.chapters.subjectId, subjectId), parentId ? eq(s.chapters.parentId, parentId) : isNull(s.chapters.parentId)));
    let node: { id: string; path: string; kind: SyllabusKind } | undefined = siblings.find((c) => same(c.nameEn, name) || same(c.nameBn, name));
    if (!node) {
      const kind: SyllabusKind = parentKind === null && /paper|পত্র/i.test(name) ? "paper" : defaultChildKind(parentKind);
      const sort = siblings.reduce((m, c) => Math.max(m, c.sort), -1) + 1;
      const inserted: { id: string }[] = await tx.insert(s.chapters).values({ subjectId, parentId, kind, nameBn: name, nameEn: name, sort }).returning({ id: s.chapters.id });
      const path = childPath(parentPath, inserted[0].id);
      await tx.update(s.chapters).set({ path }).where(eq(s.chapters.id, inserted[0].id));
      node = { id: inserted[0].id, path, kind };
      made.n++;
    }
    parentId = node.id;
    parentPath = node.path;
    parentKind = node.kind;
  }
  return parentId;
}

async function insertRow(
  tx: Tx,
  r: Row,
  ctx: { levelId: string; subjectId: string; chapterId: string | null; language: string; status: "active" | "review"; negative: number; userId: string | null; board: string | null; year: number | null },
  parent?: { id: string; sort: number },
): Promise<string> {
  const objective = ["mcq_single", "mcq_multi", "true_false"].includes(r.type);
  const [q] = await tx
    .insert(s.questions)
    .values({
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
    })
    .returning({ id: s.questions.id });
  if (r.options.length) await tx.insert(s.questionOptions).values(r.options.map((o, i) => ({ questionId: q.id, text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey, sort: i })));
  if (r.key) await tx.insert(s.answerKeys).values({ questionId: q.id, accepted: r.key.accepted, numericValue: r.key.numericValue, tolerance: r.key.tolerance });
  if (r.rubric) {
    const n = Math.max(1, r.rubric.keyPoints.length);
    const each = Math.round((r.marks / n) * 100) / 100;
    const criteria = r.rubric.keyPoints.map((p, i) => ({ name: p.slice(0, 80), maxScore: i === n - 1 ? Math.round((r.marks - each * (n - 1)) * 100) / 100 : each }));
    await tx.insert(s.rubrics).values({ questionId: q.id, modelAnswer: r.rubric.modelAnswer, keyPoints: r.rubric.keyPoints, criteria, createdBy: ctx.userId });
  }
  for (const [i, p] of r.parts.entries()) await insertRow(tx, p, ctx, { id: q.id, sort: i });
  if (!parent) await tx.update(s.questions).set({ textHash: await questionHash(r.stem, r.options.map((o) => o.text)) }).where(eq(s.questions.id, q.id));
  return q.id;
}

export async function importPack(db: DB, pack: Pack, rows: Row[], userId: string | null): Promise<PackResult> {
  const answerable = rows.reduce((n, r) => n + (r.parts.length || 1), 0);
  if (await packImported(db, pack.slug, pack.version)) return { status: "exists", questions: rows.length, answerable, examSlug: null, nodes: 0 };

  const [level] = await db.select({ id: s.levels.id }).from(s.levels).where(eq(s.levels.slug, pack.level));
  if (!level) throw new PackError(`No level with slug "${pack.level}" (see Admin → Syllabus).`);
  const [subject] = await db.select({ id: s.subjects.id }).from(s.subjects).where(and(eq(s.subjects.levelId, level.id), eq(s.subjects.slug, pack.subject)));
  if (!subject) throw new PackError(`No subject "${pack.subject}" under level "${pack.level}" (see Admin → Syllabus).`);

  const status = pack.publish ? "active" : "review";
  const made = { n: 0 };
  const examSlug = await db.transaction(async (tx) => {
    if (pack.version > 1) await retireEarlier(tx, pack.slug);
    const packNode = pack.path.length ? await nodeFor(tx, subject.id, pack.path, made) : null;
    const nodes = new Map<string, string | null>();
    const ids: string[] = [];
    const past: (typeof s.questionSources.$inferInsert)[] = [];
    for (const r of rows) {
      let chapterId = packNode;
      if (r.path) {
        const k = r.path.join("\u0000");
        if (!nodes.has(k)) nodes.set(k, await nodeFor(tx, subject.id, r.path, made));
        chapterId = nodes.get(k) ?? null;
      }
      const from = r.board ?? pack.board;
      const boards = (from ?? []).filter((b) => b.name !== "none").map((b) => ({ name: boardSlug(b.name), year: b.year ?? null, exam: b.exam ?? null }));
      const id = await insertRow(tx, r, { board: boards[0]?.name ?? null, year: boards[0]?.year ?? null, levelId: level.id, subjectId: subject.id, chapterId, language: pack.language, status, negative: pack.exam?.negative ?? 0, userId });
      ids.push(id);
      for (const b of boards) past.push({ questionId: id, kind: "past_paper", authority: b.name, year: b.year, exam: b.exam, verifiedAt: new Date(), verifiedBy: userId, createdBy: userId });
    }
    await tx.insert(s.questionSources).values(ids.map((questionId) => ({ questionId, kind: pack.source, note: packNote(pack.slug, pack.version), exam: pack.title.slice(0, 120), createdBy: userId })));
    if (past.length) await tx.insert(s.questionSources).values(past);

    if (!pack.exam) return null;
    const draw = pack.exam.draw && pack.exam.draw < rows.length ? pack.exam.draw : null;
    const total = (rows.reduce((t, r) => t + r.marks, 0) * (draw ?? rows.length)) / rows.length;
    const [exam] = await tx
      .insert(s.exams)
      .values({
        slug: pack.slug,
        title: pack.exam.title ?? pack.title,
        description: pack.description ?? null,
        locale: pack.language,
        mode: "practice",
        status: pack.publish ? "open" : "draft",
        levelId: level.id,
        subjectId: subject.id,
        chapterId: packNode,
        durationMinutes: pack.exam.minutes,
        passMarks: pack.exam.passPercent != null ? Math.round(total * pack.exam.passPercent) / 100 : null,
        // Board-style papers keep their order; passages always keep their parts together.
        shuffleQuestions: pack.exam.shuffle ?? false,
        shuffleOptions: true,
        guestAccess: pack.exam.guest ?? false,
        drawCount: draw,
        createdBy: userId,
      })
      .returning({ id: s.exams.id });
    await tx.insert(s.examQuestions).values(ids.map((questionId, sort) => ({ examId: exam.id, questionId, sort })));
    return pack.slug;
  });
  return { status: "imported", questions: rows.length, answerable, examSlug, nodes: made.n };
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

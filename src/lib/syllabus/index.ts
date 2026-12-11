import "server-only";

import { and, asc, count, eq, inArray, isNull, like, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { chapters, levels, questions, subjects } from "@/lib/db/schema";
import { slugify } from "@/lib/slug";

import { canMoveUnder, childPath, swapSort, type SyllabusKind } from "./rules";

/*
 * Syllabus management (admin /admin/syllabus): levels (a shallow tree: Job → BCS…), subjects under a
 * level, and the paper / chapter / topic tree under a subject. Levels and subjects are hidden, never
 * deleted (tutors, onboarding and profiles refer to them by slug); a tree node with questions anywhere
 * below it is hidden too, only an empty branch is deleted.
 */

/* ------------------------------------------------------------------ reads */

/** Every level and subject with question counts, for the editor's left column. */
export async function syllabusOverview() {
  const [lv, sb, qc] = await Promise.all([
    db.select().from(levels).orderBy(asc(levels.sort), asc(levels.nameEn)),
    db.select().from(subjects).orderBy(asc(subjects.sort), asc(subjects.nameEn)),
    db.select({ subjectId: questions.subjectId, n: count() }).from(questions).where(isNull(questions.parentId)).groupBy(questions.subjectId),
  ]);
  const qn = new Map(qc.map((r) => [r.subjectId, r.n]));
  return {
    levels: lv,
    subjects: sb.map((s) => ({ ...s, questions: qn.get(s.id) ?? 0 })),
  };
}

export type SyllabusRow = typeof chapters.$inferSelect & { questions: number; total: number };

/** The tree rows of one subject, each with its own and its subtree's question count. */
export async function subjectNodes(subjectId: string): Promise<SyllabusRow[]> {
  const rows = await db
    .select({ node: chapters, n: sql<number>`count(${questions.id})::int` })
    .from(chapters)
    .leftJoin(questions, and(eq(questions.chapterId, chapters.id), isNull(questions.parentId)))
    .where(eq(chapters.subjectId, subjectId))
    .groupBy(chapters.id)
    .orderBy(asc(chapters.sort));
  return rows.map((r) => ({
    ...r.node,
    questions: r.n,
    total: rows.filter((o) => o.node.path.startsWith(r.node.path)).reduce((a, o) => a + o.n, 0),
  }));
}

/** Ids of a node and everything below it (for question filters and custom quizzes). */
export async function subtreeIds(ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const roots = await db.select({ path: chapters.path }).from(chapters).where(inArray(chapters.id, ids));
  if (!roots.length) return ids;
  const rows = await db
    .select({ id: chapters.id })
    .from(chapters)
    .where(sql`${chapters.path} like any(array[${sql.join(roots.map((r) => sql`${r.path + "%"}`), sql`, `)}])`);
  return [...new Set([...ids, ...rows.map((r) => r.id)])];
}

/* ------------------------------------------------------------------ levels and subjects */

async function freeSlug(table: typeof levels | typeof subjects, base: string, levelId?: string): Promise<string> {
  const root = slugify(base) || "item";
  for (let i = 0; i < 50; i++) {
    const slug = i ? `${root}-${i + 1}` : root;
    const where = table === subjects ? and(eq(subjects.slug, slug), eq(subjects.levelId, levelId!)) : eq(levels.slug, slug);
    const [hit] = await db.select({ id: table.id }).from(table).where(where).limit(1);
    if (!hit) return slug;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function addLevel(input: { nameBn: string; nameEn: string; parentId: string | null }) {
  if (input.parentId) {
    const [p] = await db.select({ parentId: levels.parentId }).from(levels).where(eq(levels.id, input.parentId));
    if (!p) return { error: "parent_missing" as const };
    if (p.parentId) return { error: "too_deep" as const }; // two levels are enough: family → exam
  }
  const [{ n }] = await db.select({ n: count() }).from(levels).where(input.parentId ? eq(levels.parentId, input.parentId) : isNull(levels.parentId));
  const [row] = await db
    .insert(levels)
    .values({ nameBn: input.nameBn, nameEn: input.nameEn, parentId: input.parentId, slug: await freeSlug(levels, input.nameEn), sort: n })
    .returning({ id: levels.id });
  return { id: row.id };
}

export async function addSubject(input: { levelId: string; nameBn: string; nameEn: string }) {
  const [l] = await db.select({ id: levels.id }).from(levels).where(eq(levels.id, input.levelId));
  if (!l) return { error: "level_missing" as const };
  const [{ n }] = await db.select({ n: count() }).from(subjects).where(eq(subjects.levelId, input.levelId));
  const [row] = await db
    .insert(subjects)
    .values({ levelId: input.levelId, nameBn: input.nameBn, nameEn: input.nameEn, slug: await freeSlug(subjects, input.nameEn, input.levelId), sort: n })
    .returning({ id: subjects.id });
  return { id: row.id };
}

export async function renameLevel(id: string, nameBn: string, nameEn: string) {
  await db.update(levels).set({ nameBn, nameEn }).where(eq(levels.id, id));
}
export async function renameSubject(id: string, nameBn: string, nameEn: string) {
  await db.update(subjects).set({ nameBn, nameEn }).where(eq(subjects.id, id));
}
export async function hideLevel(id: string, hidden: boolean) {
  await db.update(levels).set({ hidden }).where(eq(levels.id, id));
}
export async function hideSubject(id: string, hidden: boolean) {
  await db.update(subjects).set({ hidden }).where(eq(subjects.id, id));
}

export async function moveLevel(id: string, dir: "up" | "down") {
  const [me] = await db.select({ parentId: levels.parentId }).from(levels).where(eq(levels.id, id));
  if (!me) return false;
  const sibs = await db.select({ id: levels.id, sort: levels.sort }).from(levels).where(me.parentId ? eq(levels.parentId, me.parentId) : isNull(levels.parentId));
  return writeSorts(levels, swapSort(sibs, id, dir));
}
export async function moveSubject(id: string, dir: "up" | "down") {
  const [me] = await db.select({ levelId: subjects.levelId }).from(subjects).where(eq(subjects.id, id));
  if (!me) return false;
  const sibs = await db.select({ id: subjects.id, sort: subjects.sort }).from(subjects).where(eq(subjects.levelId, me.levelId));
  return writeSorts(subjects, swapSort(sibs, id, dir));
}

async function writeSorts(table: typeof levels | typeof subjects | typeof chapters, list: { id: string; sort: number }[] | null) {
  if (!list) return false;
  for (const s of list) await db.update(table).set({ sort: s.sort }).where(eq(table.id, s.id));
  return true;
}

/* ------------------------------------------------------------------ the tree under a subject */

export async function addNode(input: { subjectId: string; parentId: string | null; kind: SyllabusKind; nameBn: string; nameEn: string | null }) {
  let parentPath: string | null = null;
  if (input.parentId) {
    const [p] = await db.select({ path: chapters.path, subjectId: chapters.subjectId }).from(chapters).where(eq(chapters.id, input.parentId));
    if (!p || p.subjectId !== input.subjectId) return { error: "parent_missing" as const };
    parentPath = p.path;
  }
  const [{ n }] = await db
    .select({ n: count() })
    .from(chapters)
    .where(and(eq(chapters.subjectId, input.subjectId), input.parentId ? eq(chapters.parentId, input.parentId) : isNull(chapters.parentId)));
  const [row] = await db
    .insert(chapters)
    .values({ subjectId: input.subjectId, parentId: input.parentId, kind: input.kind, nameBn: input.nameBn, nameEn: input.nameEn, sort: n })
    .returning({ id: chapters.id });
  await db.update(chapters).set({ path: childPath(parentPath, row.id) }).where(eq(chapters.id, row.id));
  return { id: row.id };
}

export async function updateNode(id: string, input: { nameBn: string; nameEn: string | null; kind: SyllabusKind }) {
  await db.update(chapters).set(input).where(eq(chapters.id, id));
}

export async function hideNode(id: string, hidden: boolean) {
  const [me] = await db.select({ path: chapters.path }).from(chapters).where(eq(chapters.id, id));
  if (!me) return;
  // Hiding a branch hides everything below it; showing it again shows only the node (children keep their own state).
  if (hidden) await db.update(chapters).set({ hidden: true }).where(like(chapters.path, `${me.path}%`));
  else await db.update(chapters).set({ hidden: false }).where(eq(chapters.id, id));
}

export async function reorderNode(id: string, dir: "up" | "down") {
  const [me] = await db.select({ parentId: chapters.parentId, subjectId: chapters.subjectId }).from(chapters).where(eq(chapters.id, id));
  if (!me) return false;
  const sibs = await db
    .select({ id: chapters.id, sort: chapters.sort })
    .from(chapters)
    .where(and(eq(chapters.subjectId, me.subjectId), me.parentId ? eq(chapters.parentId, me.parentId) : isNull(chapters.parentId)));
  return writeSorts(chapters, swapSort(sibs, id, dir));
}

/** Move a node (and its subtree) under another node of the same subject, or to the top. */
export async function moveNode(id: string, newParentId: string | null): Promise<"ok" | "invalid"> {
  const [me] = await db.select({ path: chapters.path, subjectId: chapters.subjectId }).from(chapters).where(eq(chapters.id, id));
  if (!me) return "invalid";
  let parentPath: string | null = null;
  if (newParentId) {
    const [p] = await db.select({ path: chapters.path, subjectId: chapters.subjectId }).from(chapters).where(eq(chapters.id, newParentId));
    if (!p || p.subjectId !== me.subjectId) return "invalid";
    parentPath = p.path;
  }
  if (!canMoveUnder(me.path, parentPath)) return "invalid";
  const to = childPath(parentPath, id);
  const [{ n }] = await db
    .select({ n: count() })
    .from(chapters)
    .where(and(eq(chapters.subjectId, me.subjectId), newParentId ? eq(chapters.parentId, newParentId) : isNull(chapters.parentId)));
  await db.transaction(async (tx) => {
    await tx.update(chapters).set({ parentId: newParentId, sort: n }).where(eq(chapters.id, id));
    await tx
      .update(chapters)
      .set({ path: sql`${to} || substr(${chapters.path}, ${me.path.length + 1})` })
      .where(like(chapters.path, `${me.path}%`));
  });
  return "ok";
}

/** Delete an empty branch; a branch with questions is hidden instead (questions keep their place). */
export async function deleteNode(id: string): Promise<"deleted" | "hidden" | "missing"> {
  const [me] = await db.select({ path: chapters.path }).from(chapters).where(eq(chapters.id, id));
  if (!me) return "missing";
  const [{ n }] = await db
    .select({ n: count() })
    .from(questions)
    .innerJoin(chapters, eq(chapters.id, questions.chapterId))
    .where(like(chapters.path, `${me.path}%`));
  if (n > 0) {
    await hideNode(id, true);
    return "hidden";
  }
  await db.delete(chapters).where(eq(chapters.id, id)); // children go with it (on delete cascade)
  return "deleted";
}

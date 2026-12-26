import "server-only";

import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { chapters, examPatterns, examQuestions, exams, levels, questions, subjects, type PatternSection } from "@/lib/db/schema";
import { slugify } from "@/lib/slug";
import { subtreeIds } from "@/lib/syllabus";

import { keepTogether, sketch } from "../alike";
import { pickForSection, totals, type Difficulty } from "./rules";

/*
 * Exam patterns (docs/QUESTION_BANK.md, P6): saved blueprints and the generator that turns one into a draft exam.
 * Only active, top-level, single-answer-or-rule-graded questions are drawn; a section that has too few is reported
 * (the exam is still made with what there is, as a draft, for a person to finish).
 */

export type Shortfall = { section: string; wanted: number; found: number };

export async function listPatterns() {
  return db
    .select({ p: examPatterns, level: levels.nameEn, exams: sql<number>`(select count(*)::int from ${exams} e where e.pattern_id = ${examPatterns.id})` })
    .from(examPatterns)
    .leftJoin(levels, eq(levels.id, examPatterns.levelId))
    .orderBy(asc(examPatterns.hidden), desc(examPatterns.updatedAt));
}

export async function getPattern(id: string) {
  const [p] = await db.select().from(examPatterns).where(eq(examPatterns.id, id));
  return p ?? null;
}

/** Active top-level questions of a section's syllabus part (and below), objective ones only. */
async function poolFor(sec: PatternSection) {
  const where = [eq(questions.status, "active"), isNull(questions.parentId), eq(questions.subjectId, sec.subjectId!), inArray(questions.evaluation, ["rule", "hybrid"])];
  if (sec.chapterId) where.push(inArray(questions.chapterId, await subtreeIds([sec.chapterId])));
  const rows = await db
    .select({ id: questions.id, difficulty: questions.difficulty, stem: questions.stem, answers: sql<string[] | null>`(select array_agg(o.text) from question_options o where o.question_id = "questions"."id" and o.is_correct)` })
    .from(questions)
    .where(and(...where));
  return rows.map((r) => ({ id: r.id, difficulty: r.difficulty as Difficulty, s: sketch(r) }));
}

/** How many usable questions each section has now (the pattern page shows it before generating). */
export async function sectionSupply(sections: PatternSection[]): Promise<number[]> {
  return Promise.all(sections.map(async (s) => (s.subjectId ? (await poolFor(s)).length : 0)));
}

async function freeSlug(base: string) {
  const root = slugify(base).slice(0, 60) || "exam";
  for (let i = 0; i < 30; i++) {
    const slug = i ? `${root}-${i + 1}` : root;
    const [hit] = await db.select({ id: exams.id }).from(exams).where(eq(exams.slug, slug));
    if (!hit) return slug;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export type GenerateOptions = {
  title: string;
  /** fixed: one paper for everyone; random: a pool `poolFactor` × larger and every attempt draws its own paper. */
  kind: "fixed" | "random";
  poolFactor: number;
  mode: "practice" | "live";
};

/** Make a draft exam from a pattern. Returns the exam and any sections that ran short. */
export async function generateFromPattern(patternId: string, o: GenerateOptions, userId: string): Promise<{ examId: string; shortfalls: Shortfall[] } | { error: string }> {
  const p = await getPattern(patternId);
  if (!p) return { error: "Pattern not found." };
  if (!p.sections.length) return { error: "The pattern has no sections." };
  const missing = p.sections.filter((s) => !s.subjectId).map((s) => s.title);
  if (missing.length) return { error: `Pick a subject for: ${missing.join(", ")}.` };
  const random = o.kind === "random" && o.mode === "practice";
  const factor = random ? Math.max(2, Math.min(5, o.poolFactor)) : 1;

  const taken = new Set<string>();
  const shortfalls: Shortfall[] = [];
  const picked: { id: string; section: number; marks: number }[] = [];
  for (const [i, sec] of p.sections.entries()) {
    const pool = await poolFor(sec);
    const want = sec.count * factor;
    const chosen = keepTogether(pickForSection(pool, want, sec.mix, taken, Math.random, (q) => q.s), (q) => q.s.group);
    chosen.forEach((q) => taken.add(q.id));
    picked.push(...chosen.map((q) => ({ id: q.id, section: i, marks: sec.marks })));
    // Random mode needs at least the section's own count; fixed needs all of it.
    if (chosen.length < (random ? sec.count : want)) shortfalls.push({ section: sec.title, wanted: random ? sec.count : want, found: chosen.length });
  }
  const t = totals(p.sections);
  const plan = random ? p.sections.map((s, i) => Math.min(s.count, picked.filter((q) => q.section === i).length)) : null;
  const subjectIds = [...new Set(p.sections.map((s) => s.subjectId))];
  const [exam] = await db
    .insert(exams)
    .values({
      slug: await freeSlug(o.title),
      title: o.title,
      description: p.description,
      locale: p.locale,
      mode: o.mode,
      status: "draft",
      levelId: p.levelId,
      subjectId: subjectIds.length === 1 ? subjectIds[0] : null,
      durationMinutes: p.durationMinutes,
      passMarks: p.passPercent ? Math.round((t.marks * p.passPercent) / 100) : null,
      preset: p.preset,
      negativePerWrong: p.negativePerWrong,
      lockAnswers: p.preset === "bcs",
      // Sections keep the pattern's order; questions shuffle inside them.
      shuffleQuestions: true,
      drawCount: plan ? plan.reduce((a, b) => a + b, 0) : null,
      drawPlan: plan,
      patternId: p.id,
      createdBy: userId,
    })
    .returning({ id: exams.id });
  if (picked.length) await db.insert(examQuestions).values(picked.map((q, sort) => ({ examId: exam.id, questionId: q.id, sort, section: q.section, marksOverride: q.marks })));
  return { examId: exam.id, shortfalls };
}

/**
 * Chapter-wise model tests: one practice exam per syllabus chapter (under the subject) that has at least `count`
 * active questions in it and below, unless one was made for that chapter before. Drafts, for a person to open.
 */
export async function generateChapterTests(o: { subjectId: string; count: number; durationMinutes: number; locale: string }, userId: string): Promise<{ made: number; skipped: { chapter: string; found: number }[]; existed: number }> {
  const [subject] = await db.select({ id: subjects.id, levelId: subjects.levelId, nameBn: subjects.nameBn }).from(subjects).where(eq(subjects.id, o.subjectId));
  if (!subject) return { made: 0, skipped: [], existed: 0 };
  const nodes = await db
    .select({ id: chapters.id, nameBn: chapters.nameBn, nameEn: chapters.nameEn })
    .from(chapters)
    .where(and(eq(chapters.subjectId, subject.id), eq(chapters.kind, "chapter"), eq(chapters.hidden, false)))
    .orderBy(asc(chapters.path), asc(chapters.sort));
  if (!nodes.length) return { made: 0, skipped: [], existed: 0 };
  const done = new Set((await db.select({ c: exams.chapterId }).from(exams).where(and(isNotNull(exams.chapterId), inArray(exams.chapterId, nodes.map((n) => n.id))))).map((r) => r.c));
  let made = 0;
  let existed = 0;
  const skipped: { chapter: string; found: number }[] = [];
  for (const n of nodes) {
    if (done.has(n.id)) {
      existed++;
      continue;
    }
    const pool = await poolFor({ title: n.nameBn, subjectId: subject.id, chapterId: n.id, count: o.count, marks: 1, mix: null });
    if (pool.length < o.count) {
      skipped.push({ chapter: n.nameBn, found: pool.length });
      continue;
    }
    const chosen = keepTogether(pickForSection(pool, o.count, { easy: 30, medium: 50, hard: 20 }, new Set(), Math.random, (q) => q.s), (q) => q.s.group);
    const title = o.locale === "en" && n.nameEn ? `${n.nameEn} — model test` : `${n.nameBn} — মডেল টেস্ট`;
    const [exam] = await db
      .insert(exams)
      .values({ slug: await freeSlug(`${subject.nameBn}-${n.nameEn ?? n.nameBn}-model-test`), title, locale: o.locale, mode: "practice", status: "draft", levelId: subject.levelId, subjectId: subject.id, chapterId: n.id, durationMinutes: o.durationMinutes, shuffleQuestions: true, createdBy: userId })
      .returning({ id: exams.id });
    await db.insert(examQuestions).values(chosen.map((q, sort) => ({ examId: exam.id, questionId: q.id, sort })));
    made++;
  }
  return { made, skipped, existed };
}

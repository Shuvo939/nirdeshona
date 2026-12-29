/*
 * Idempotent editorial content: rows are matched by slug (articles, documents, exams) or text (quotes)
 * and existing rows are never changed, so editors' later edits are safe.
 */
import { and, asc, eq, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import * as s from "../../src/lib/db/schema";

import { parseExercise } from "../../src/lib/exercises/parse";
import { readSettings } from "../../src/lib/exercises/settings";

import { EDUCATION } from "./articles-education";
import { ENGLISH } from "./articles-en";
import { HEALTH } from "./articles-health";
import { LEGAL } from "./articles-legal";
import { MORE } from "./articles-more";
import { PERSPECTIVE } from "./articles-perspective";
import { PRACTICE } from "./articles-practice";
import { COURSES } from "./courses";
import { EXAMS, type SeedQuestion } from "./exams";
import { EXERCISES } from "./exercises";
import { seedQuoteAuthors } from "./quote-authors";
import { noQuotesYet, reviewFirstQuotes, seedQuoteBatches } from "./quotes-checked";
import { DOCUMENTS, QUOTES } from "./quotes-docs";
import { seedBlogBatch } from "./blog/seed-blog";
import { syncEnglishCourse, syncIctCourse } from "./kit-courses";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { splitMarks } from "../../src/lib/grading/criteria";
import { readPack } from "../../src/lib/packs/schema";
import { importPack } from "../../src/lib/packs/write";

type DB = PostgresJsDatabase<typeof s>;

const REVIEW_SECTIONS = new Set(["health", "legal"]);

function readingMinutes(md: string) {
  return Math.max(1, Math.round(md.split(/\s+/).filter(Boolean).length / 180));
}

const MERGED = new Set(["education", "health", "perspective", "legal"]);

async function catId(db: DB, section: string, category: string): Promise<{ sectionId: string; categoryId: string } | null> {
  const [row] = await db
    .select({ sectionId: s.sections.id, categoryId: s.categories.id })
    .from(s.categories)
    .innerJoin(s.sections, eq(s.sections.id, s.categories.sectionId))
    .where(and(eq(s.sections.slug, section), eq(s.categories.slug, category)));
  if (row || !MERGED.has(section)) return row ?? null;
  // That section's writing lives in the blog now (migration 0071): its category is a blog
  // sub-category, renamed "<section>-<slug>" where the blog already had the slug.
  return (await catId(db, "blog", `${section}-${category}`)) ?? (await catId(db, "blog", category));
}

async function articles(db: DB, authorId: string | null) {
  const all = [...EDUCATION, ...HEALTH, ...PERSPECTIVE, ...LEGAL, ...ENGLISH, ...PRACTICE, ...MORE];
  let added = 0;
  for (const [i, a] of all.entries()) {
    const ids = await catId(db, a.section, a.category);
    if (!ids) {
      console.warn(`  skip article ${a.slug}: no category ${a.section}/${a.category}`);
      continue;
    }
    const review = REVIEW_SECTIONS.has(a.section);
    const res = await db
      .insert(s.articles)
      .values({
        ...ids,
        locale: a.locale ?? "bn",
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt,
        body: a.body,
        authorId,
        status: review ? "review" : "published",
        // Spread publish dates over the past weeks so lists have a natural order.
        publishedAt: review ? null : new Date(Date.now() - (all.length - i) * 26 * 3600_000),
        readingMinutes: readingMinutes(a.body),
        seoDescription: a.excerpt,
      })
      .onConflictDoNothing()
      .returning({ id: s.articles.id });
    added += res.length;
    // A new article is its own post (bilingual model); English twins are linked below.
    for (const { id } of res) {
      await db.insert(s.posts).values({ id, originalLocale: a.locale ?? "bn" }).onConflictDoNothing();
      await db.update(s.articles).set({ postId: id }).where(eq(s.articles.id, id));
    }
  }
  // Link English versions to their Bangla originals (same slug).
  await db.execute(sql`
    update articles en set translation_of = bn.id
    from articles bn
    where en.locale = 'en' and bn.locale = 'bn' and en.slug = bn.slug and en.translation_of is null`);
  console.log(`✓ articles: ${added} new (health/legal wait in review)`);
}

async function quotes(db: DB) {
  let added = 0;
  // Only into an empty table: a quote staff corrected or removed must not come back.
  if (await noQuotesYet(db)) for (const q of QUOTES) {
    const ids = await catId(db, "quotes", q.category);
    await db.insert(s.quotes).values({ categoryId: ids?.categoryId ?? null, locale: q.locale, text: q.text, author: q.author, source: q.source ?? null, status: "published" });
    added++;
  }
  console.log(`✓ quotes: ${added} new`);
  await seedQuoteBatches(db);
  await reviewFirstQuotes(db);
}

async function documents(db: DB) {
  let added = 0;
  for (const d of DOCUMENTS) {
    const ids = await catId(db, "documents", d.category);
    const res = await db
      .insert(s.documents)
      .values({ categoryId: ids?.categoryId ?? null, slug: d.slug, titleBn: d.titleBn, titleEn: d.titleEn, descriptionBn: d.descriptionBn, descriptionEn: d.descriptionEn, sourceUrl: d.sourceUrl, status: "published" })
      .onConflictDoNothing()
      .returning({ id: s.documents.id });
    added += res.length;
  }
  console.log(`✓ documents: ${added} new`);
}

async function addQuestion(db: DB, q: SeedQuestion, base: { levelId: string; subjectId: string; language: "bn" | "en"; negative: number }) {
  const common = { levelId: base.levelId, subjectId: base.subjectId, language: base.language, status: "active" as const, difficulty: "medium" as const };
  if (q.t === "sa") {
    const [row] = await db.insert(s.questions).values({ ...common, type: "written", evaluation: "ai", stem: q.q, marks: q.marks }).returning({ id: s.questions.id });
    await db.insert(s.rubrics).values({
      questionId: row.id,
      modelAnswer: q.model,
      keyPoints: q.points,
      criteria: splitMarks(q.marks, q.points, base.language),
    });
    return row.id;
  }
  const type = q.t === "mcq" ? "mcq_single" : q.t === "tf" ? "true_false" : q.t === "fb" ? "fill_blank" : "numeric";
  const [row] = await db
    .insert(s.questions)
    .values({ ...common, type, evaluation: "rule", stem: q.q, marks: 1, negativeMarks: q.t === "mcq" || q.t === "tf" ? base.negative : 0, explanation: q.e ?? null })
    .returning({ id: s.questions.id });
  if (q.t === "mcq") await db.insert(s.questionOptions).values(q.o.map((text, i) => ({ questionId: row.id, text, isCorrect: i === q.a, sort: i })));
  if (q.t === "tf")
    await db.insert(s.questionOptions).values([
      { questionId: row.id, text: "true", isCorrect: q.a, sort: 0 },
      { questionId: row.id, text: "false", isCorrect: !q.a, sort: 1 },
    ]);
  if (q.t === "fb") await db.insert(s.answerKeys).values({ questionId: row.id, accepted: q.a });
  if (q.t === "num") await db.insert(s.answerKeys).values({ questionId: row.id, numericValue: q.a, tolerance: 0 });
  return row.id;
}

async function exams(db: DB, createdBy: string | null) {
  let added = 0;
  for (const e of EXAMS) {
    const [exists] = await db.select({ id: s.exams.id }).from(s.exams).where(eq(s.exams.slug, e.slug));
    if (exists) continue;
    const [lvl] = await db.select().from(s.levels).where(eq(s.levels.slug, e.level));
    const [sub] = lvl ? await db.select().from(s.subjects).where(and(eq(s.subjects.levelId, lvl.id), eq(s.subjects.slug, e.subject))) : [];
    if (!lvl || !sub) {
      console.warn(`  skip exam ${e.slug}: no ${e.level}/${e.subject}`);
      continue;
    }
    await db.transaction(async (tx) => {
      const ids: string[] = [];
      for (const q of e.questions) ids.push(await addQuestion(tx as unknown as DB, q, { levelId: lvl.id, subjectId: sub.id, language: e.locale, negative: e.negative ?? 0 }));
      const [exam] = await tx
        .insert(s.exams)
        .values({
          slug: e.slug,
          title: e.title,
          description: e.description,
          locale: e.locale,
          mode: "practice",
          status: "open",
          levelId: lvl.id,
          subjectId: sub.id,
          durationMinutes: e.minutes,
          shuffleQuestions: true,
          shuffleOptions: true,
          createdBy,
        })
        .returning({ id: s.exams.id });
      await tx.insert(s.examQuestions).values(ids.map((questionId, sort) => ({ examId: exam.id, questionId, sort })));
    });
    added++;
  }
  console.log(`✓ exams: ${added} new (${EXAMS.length} in the library)`);
}

async function courses(db: DB, ownerId: string | null) {
  let added = 0;
  for (const c of COURSES) {
    const [exists] = await db.select({ id: s.courses.id }).from(s.courses).where(eq(s.courses.slug, c.slug));
    if (exists) continue;
    const [lvl] = c.level ? await db.select().from(s.levels).where(eq(s.levels.slug, c.level)) : [];
    const [sub] = lvl && c.subject ? await db.select().from(s.subjects).where(and(eq(s.subjects.levelId, lvl.id), eq(s.subjects.slug, c.subject))) : [];
    // Quiz lessons need their exam; a missing one is skipped with a warning.
    const examIds = new Map<string, string>();
    for (const l of c.modules.flatMap((m) => m.lessons)) {
      if (l.kind !== "quiz") continue;
      const [e] = await db.select({ id: s.exams.id }).from(s.exams).where(eq(s.exams.slug, l.exam));
      if (e) examIds.set(l.exam, e.id);
      else console.warn(`  course ${c.slug}: no exam ${l.exam}, quiz lesson skipped`);
    }
    await db.transaction(async (tx) => {
      const [course] = await tx
        .insert(s.courses)
        .values({
          slug: c.slug,
          locale: c.locale,
          title: c.title,
          subtitle: c.subtitle,
          description: c.description,
          levelId: lvl?.id ?? null,
          subjectId: sub?.id ?? null,
          difficulty: c.difficulty,
          category: c.category ?? "basic",
          status: "published",
          instructorId: ownerId,
          instructorName: c.locale === "bn" ? "নির্দেশনা টিম" : "Nirdeshona team",
          outcomes: c.outcomes,
          requirements: c.requirements,
          featured: c.featured ?? false,
          passPercent: c.passPercent ?? 60,
          publishedAt: new Date(Date.now() - (COURSES.length - added) * 48 * 3600_000),
          createdBy: ownerId,
        })
        .returning({ id: s.courses.id });
      let sort = 0;
      for (const [mi, m] of c.modules.entries()) {
        const [mod] = await tx.insert(s.courseModules).values({ courseId: course.id, title: m.title, sort: mi }).returning({ id: s.courseModules.id });
        for (const l of m.lessons) {
          if (l.kind === "quiz" && !examIds.has(l.exam)) continue;
          await tx.insert(s.courseLessons).values({
            courseId: course.id,
            moduleId: mod.id,
            title: l.title,
            kind: l.kind,
            body: l.body ?? "",
            examId: l.kind === "quiz" ? examIds.get(l.exam)! : null,
            minutes: l.minutes,
            preview: l.preview ?? false,
            sort: sort++,
          });
        }
      }
    });
    added++;
  }
  console.log(`✓ courses: ${added} new (${COURSES.length} in the library)`);
}

async function exercises(db: DB, ownerId: string | null) {
  let added = 0;
  for (const e of EXERCISES) {
    const p = parseExercise(e.kind, e.source);
    if (!p.ok) throw new Error(`exercise ${e.slug}: ${p.error}`);
    const res = await db
      .insert(s.exercises)
      .values({
        slug: e.slug,
        title: e.title,
        kind: e.kind,
        source: e.source,
        data: p.data,
        settings: readSettings(e.settings ?? {}),
        explanation: e.explanation ?? null,
        tags: e.tags ?? [],
        status: "published",
        createdBy: ownerId,
        updatedBy: ownerId,
      })
      .onConflictDoNothing()
      .returning({ id: s.exercises.id });
    added += res.length;
  }
  console.log(`✓ exercises: ${added} new (${EXERCISES.length} in the library)`);
}

export async function seedContent(db: DB) {
  // Content is credited to the first super admin (if one exists yet).
  const [owner] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.role, "super_admin")).orderBy(asc(s.users.createdAt)).limit(1);
  await exercises(db, owner?.id ?? null);
  await articles(db, owner?.id ?? null);
  await seedBlogBatch(db, owner?.id ?? null);
  await quotes(db);
  await seedQuoteAuthors(db);
  await documents(db);
  await exams(db, owner?.id ?? null);
  await packs(db, owner?.id ?? null);
  await courses(db, owner?.id ?? null);
  await syncIctCourse(db, owner?.id ?? null);
  await syncEnglishCourse(db, owner?.id ?? null);
}

/** Question packs in content/packs (any depth); each is imported once (lib/packs). A broken pack is reported, not fatal. */
async function packs(db: DB, ownerId: string | null) {
  const root = join(process.cwd(), "content", "packs");
  const files: string[] = [];
  const walk = (dir: string) => {
    let names: string[] = [];
    try {
      names = readdirSync(dir);
    } catch {
      return;
    }
    for (const n of names.sort()) {
      const p = join(dir, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (n.endsWith(".json")) files.push(p);
    }
  };
  walk(root);
  let added = 0;
  let failed = 0;
  for (const f of files) {
    const read = readPack(JSON.parse(readFileSync(f, "utf8")));
    if ("errors" in read) {
      failed++;
      console.warn(`  pack ${f}: ${read.errors.join("; ")}`);
      continue;
    }
    try {
      const res = await importPack(db, read.pack, read.rows, ownerId);
      if (res.status === "imported") added++;
    } catch (e) {
      failed++;
      console.warn(`  pack ${read.pack.slug}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  console.log(`✓ question packs: ${added} new (${files.length} in content/packs${failed ? `, ${failed} skipped` : ""})`);
}

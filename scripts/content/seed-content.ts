/*
 * Idempotent editorial content: rows are matched by slug (articles, documents, exams) or text (quotes)
 * and existing rows are never changed, so editors' later edits are safe.
 */
import { asc, eq, inArray, sql } from "drizzle-orm";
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
import { addArticles, seedBlogBatch } from "./blog/seed-blog";
import { syncEnglishCourse, syncEnglishFirstCourse, syncIctCourse } from "./kit-courses";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import type { Part } from "./ledger";

import { splitMarks } from "../../src/lib/grading/criteria";
import { readPack } from "../../src/lib/packs/schema";
import { importPacks, inPieces, levelPlaces, newBatch, writeBatch, type QuestionBatch } from "../../src/lib/packs/write";

type DB = PostgresJsDatabase<typeof s>;

const REVIEW_SECTIONS = new Set(["health", "legal"]);

function readingMinutes(md: string) {
  return Math.max(1, Math.round(md.split(/\s+/).filter(Boolean).length / 180));
}

const MERGED = new Set(["education", "health", "perspective", "legal"]);

type Place = { sectionId: string; categoryId: string };
let places: Promise<Map<string, Place>> | null = null;
const allPlaces = async (db: DB) =>
  new Map(
    (await db.select({ section: s.sections.slug, category: s.categories.slug, sectionId: s.sections.id, categoryId: s.categories.id }).from(s.categories).innerJoin(s.sections, eq(s.sections.id, s.categories.sectionId))).map((r) => [
      `${r.section}/${r.category}`,
      { sectionId: r.sectionId, categoryId: r.categoryId },
    ]),
  );

async function catId(db: DB, section: string, category: string): Promise<Place | null> {
  const row = (await (places ??= allPlaces(db))).get(`${section}/${category}`);
  if (row || !MERGED.has(section)) return row ?? null;
  // That section's writing lives in the blog now (migration 0071): its category is a blog
  // sub-category, renamed "<section>-<slug>" where the blog already had the slug.
  return (await catId(db, "blog", `${section}-${category}`)) ?? (await catId(db, "blog", category));
}

async function articles(db: DB, authorId: string | null) {
  const all = [...EDUCATION, ...HEALTH, ...PERSPECTIVE, ...LEGAL, ...ENGLISH, ...PRACTICE, ...MORE];
  const have = new Set((await db.select({ locale: s.articles.locale, slug: s.articles.slug }).from(s.articles)).map((a) => `${a.locale}/${a.slug}`));
  let whole = true;
  const rows: (typeof s.articles.$inferInsert & { id: string })[] = [];
  for (const [i, a] of all.entries()) {
    const locale = a.locale ?? "bn";
    if (have.has(`${locale}/${a.slug}`)) continue;
    const ids = await catId(db, a.section, a.category);
    if (!ids) {
      console.warn(`  skip article ${a.slug}: no category ${a.section}/${a.category}`);
      whole = false;
      continue;
    }
    have.add(`${locale}/${a.slug}`);
    const review = REVIEW_SECTIONS.has(a.section);
    // A new article is its own post (bilingual model); English twins are linked below.
    const id = crypto.randomUUID();
    rows.push({
      ...ids,
      id,
      postId: id,
      locale,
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
    });
  }
  await addArticles(db, rows);
  // Link English versions to their Bangla originals (same slug).
  await db.execute(sql`
    update articles en set translation_of = bn.id
    from articles bn
    where en.locale = 'en' and bn.locale = 'bn' and en.slug = bn.slug and en.translation_of is null`);
  console.log(`✓ articles: ${rows.length} new (health/legal wait in review)`);
  return whole;
}

async function quotes(db: DB) {
  let added = 0;
  // Only into an empty table: a quote staff corrected or removed must not come back.
  if (await noQuotesYet(db)) {
    const rows: (typeof s.quotes.$inferInsert)[] = [];
    for (const q of QUOTES) rows.push({ categoryId: (await catId(db, "quotes", q.category))?.categoryId ?? null, locale: q.locale, text: q.text, author: q.author, source: q.source ?? null, status: "published" });
    await inPieces(rows, (x) => db.insert(s.quotes).values(x));
    added = rows.length;
  }
  console.log(`✓ quotes: ${added} new`);
  await seedQuoteBatches(db);
  await reviewFirstQuotes(db);
}

async function documents(db: DB) {
  const rows = [];
  for (const d of DOCUMENTS) {
    const ids = await catId(db, "documents", d.category);
    rows.push({ categoryId: ids?.categoryId ?? null, slug: d.slug, titleBn: d.titleBn, titleEn: d.titleEn, descriptionBn: d.descriptionBn, descriptionEn: d.descriptionEn, sourceUrl: d.sourceUrl, status: "published" as const });
  }
  const added = await db.insert(s.documents).values(rows).onConflictDoNothing().returning({ id: s.documents.id });
  console.log(`✓ documents: ${added.length} new`);
}

function addQuestion(to: QuestionBatch, q: SeedQuestion, base: { levelId: string; subjectId: string; language: "bn" | "en"; negative: number }) {
  const questionId = crypto.randomUUID();
  const common = { id: questionId, levelId: base.levelId, subjectId: base.subjectId, language: base.language, status: "active" as const, difficulty: "medium" as const };
  if (q.t === "sa") {
    to.questions.push({ ...common, type: "written", evaluation: "ai", stem: q.q, marks: q.marks });
    to.rubrics.push({ questionId, modelAnswer: q.model, keyPoints: q.points, criteria: splitMarks(q.marks, q.points, base.language) });
    return questionId;
  }
  const type = q.t === "mcq" ? "mcq_single" : q.t === "tf" ? "true_false" : q.t === "fb" ? "fill_blank" : "numeric";
  to.questions.push({ ...common, type, evaluation: "rule", stem: q.q, marks: 1, negativeMarks: q.t === "mcq" || q.t === "tf" ? base.negative : 0, explanation: q.e ?? null });
  if (q.t === "mcq") to.options.push(...q.o.map((text, i) => ({ questionId, text, isCorrect: i === q.a, sort: i })));
  if (q.t === "tf") to.options.push({ questionId, text: "true", isCorrect: q.a, sort: 0 }, { questionId, text: "false", isCorrect: !q.a, sort: 1 });
  if (q.t === "fb") to.keys.push({ questionId, accepted: q.a });
  if (q.t === "num") to.keys.push({ questionId, numericValue: q.a, tolerance: 0 });
  return questionId;
}

async function exams(db: DB, createdBy: string | null) {
  let whole = true;
  const have = new Set((await db.select({ slug: s.exams.slug }).from(s.exams).where(inArray(s.exams.slug, EXAMS.map((e) => e.slug)))).map((e) => e.slug));
  const fresh = EXAMS.filter((e) => !have.has(e.slug));
  const places = fresh.length ? await levelPlaces(db) : new Map();
  const batch = newBatch();
  const rows: (typeof s.exams.$inferInsert)[] = [];
  const links: (typeof s.examQuestions.$inferInsert)[] = [];
  for (const e of fresh) {
    const at = places.get(`${e.level}/${e.subject}`);
    if (!at?.subjectId) {
      console.warn(`  skip exam ${e.slug}: no ${e.level}/${e.subject}`);
      whole = false;
      continue;
    }
    const id = crypto.randomUUID();
    const { levelId, subjectId } = at;
    links.push(...e.questions.map((q, sort) => ({ examId: id, questionId: addQuestion(batch, q, { levelId, subjectId, language: e.locale, negative: e.negative ?? 0 }), sort })));
    rows.push({ id, slug: e.slug, title: e.title, description: e.description, locale: e.locale, mode: "practice", status: "open", levelId, subjectId, durationMinutes: e.minutes, shuffleQuestions: true, shuffleOptions: true, createdBy });
  }
  if (rows.length)
    await db.transaction(async (tx) => {
      await writeBatch(tx, batch);
      await tx.insert(s.exams).values(rows);
      await inPieces(links, (x) => tx.insert(s.examQuestions).values(x), 1000);
    });
  console.log(`✓ exams: ${rows.length} new (${EXAMS.length} in the library)`);
  return whole;
}

async function courses(db: DB, ownerId: string | null) {
  const have = new Set((await db.select({ slug: s.courses.slug }).from(s.courses).where(inArray(s.courses.slug, COURSES.map((c) => c.slug)))).map((c) => c.slug));
  const fresh = COURSES.filter((c) => !have.has(c.slug));
  const added = { courses: [] as (typeof s.courses.$inferInsert)[], modules: [] as (typeof s.courseModules.$inferInsert)[], lessons: [] as (typeof s.courseLessons.$inferInsert)[] };
  if (fresh.length) {
    const places = await levelPlaces(db);
    // Quiz lessons need their exam; a missing one is skipped with a warning.
    const quizzes = fresh.flatMap((c) => c.modules.flatMap((m) => m.lessons.flatMap((l) => (l.kind === "quiz" ? [l.exam] : []))));
    const examIds = new Map(quizzes.length ? (await db.select({ id: s.exams.id, slug: s.exams.slug }).from(s.exams).where(inArray(s.exams.slug, quizzes))).map((e) => [e.slug, e.id]) : []);
    for (const [n, c] of fresh.entries()) {
      const courseId = crypto.randomUUID();
      const at = c.level ? (places.get(`${c.level}/${c.subject}`) ?? places.get(c.level)) : null;
      added.courses.push({
        id: courseId,
        slug: c.slug,
        locale: c.locale,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        levelId: at?.levelId ?? null,
        subjectId: at?.subjectId ?? null,
        difficulty: c.difficulty,
        category: c.category ?? "basic",
        status: "published",
        instructorId: ownerId,
        instructorName: c.locale === "bn" ? "নির্দেশনা টিম" : "Nirdeshona team",
        outcomes: c.outcomes,
        requirements: c.requirements,
        featured: c.featured ?? false,
        passPercent: c.passPercent ?? 60,
        publishedAt: new Date(Date.now() - (COURSES.length - n) * 48 * 3600_000),
        createdBy: ownerId,
      });
      let sort = 0;
      for (const [mi, m] of c.modules.entries()) {
        const moduleId = crypto.randomUUID();
        added.modules.push({ id: moduleId, courseId, title: m.title, sort: mi });
        for (const l of m.lessons) {
          if (l.kind === "quiz" && !examIds.has(l.exam)) {
            console.warn(`  course ${c.slug}: no exam ${l.exam}, quiz lesson skipped`);
            continue;
          }
          added.lessons.push({ courseId, moduleId, title: l.title, kind: l.kind, body: l.body ?? "", examId: l.kind === "quiz" ? examIds.get(l.exam)! : null, minutes: l.minutes, preview: l.preview ?? false, sort: sort++ });
        }
      }
    }
    await db.transaction(async (tx) => {
      await tx.insert(s.courses).values(added.courses);
      await tx.insert(s.courseModules).values(added.modules);
      await inPieces(added.lessons, (x) => tx.insert(s.courseLessons).values(x));
    });
  }
  console.log(`✓ courses: ${added.courses.length} new (${COURSES.length} in the library)`);
}

async function exercises(db: DB, ownerId: string | null) {
  const rows = EXERCISES.map((e) => {
    const p = parseExercise(e.kind, e.source);
    if (!p.ok) throw new Error(`exercise ${e.slug}: ${p.error}`);
    return {
      slug: e.slug,
      title: e.title,
      kind: e.kind,
      source: e.source,
      data: p.data,
      settings: readSettings(e.settings ?? {}),
      explanation: e.explanation ?? null,
      tags: e.tags ?? [],
      status: "published" as const,
      createdBy: ownerId,
      updatedBy: ownerId,
    };
  });
  const added = await db.insert(s.exercises).values(rows).onConflictDoNothing().returning({ id: s.exercises.id });
  console.log(`✓ exercises: ${added.length} new (${EXERCISES.length} in the library)`);
}

/** The starter content in parts: each goes in again only when its files change (./ledger.ts). A part that others stand on comes first. */
export async function contentParts(db: DB): Promise<Part[]> {
  // Content is credited to the first super admin (if one exists yet).
  const [owner] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.role, "super_admin")).orderBy(asc(s.users.createdAt)).limit(1);
  const id = owner?.id ?? null;
  const self = "scripts/content/seed-content.ts";
  const c = (...names: string[]) => names.map((n) => `scripts/content/${n}`);
  return [
    { name: "exercises", from: [...c("exercises.ts"), "src/lib/exercises/parse.ts", "src/lib/exercises/settings.ts"], alone: [self], run: () => exercises(db, id) },
    { name: "articles", from: c("articles-education.ts", "articles-en.ts", "articles-health.ts", "articles-legal.ts", "articles-more.ts", "articles-perspective.ts", "articles-practice.ts"), alone: [self], run: () => articles(db, id) },
    { name: "blog", from: c("blog/seed-blog.ts"), run: () => seedBlogBatch(db, id) },
    { name: "quotes", from: c("quotes-checked.ts", "quotes-docs.ts"), alone: [self], run: () => quotes(db) },
    // New quotes are tied to their authors here, so this follows the quotes.
    { name: "quote authors", from: c("quote-authors.ts", "quotes-checked.ts", "quotes-docs.ts"), run: () => seedQuoteAuthors(db) },
    { name: "documents", from: c("quotes-docs.ts"), alone: [self], run: () => documents(db) },
    { name: "exams", from: [...c("exams.ts"), "src/lib/grading/criteria.ts"], alone: [self], run: () => exams(db, id) },
    { name: "question packs", from: ["content/packs", "src/lib/packs/schema.ts", "src/lib/packs/write.ts"], alone: [self], run: () => packs(db, id) },
    { name: "courses", from: c("courses.ts"), alone: [self], run: () => courses(db, id) },
    { name: "hsc-ict", from: ["src/lib/ict/course-rows.ts"], alone: c("kit-courses.ts"), run: () => syncIctCourse(db, id) },
    { name: "hsc-english-2nd", from: ["src/lib/eng2/course-rows.ts"], alone: c("kit-courses.ts"), run: () => syncEnglishCourse(db, id) },
    { name: "hsc-english-1st", from: ["src/lib/eng1/course-rows.ts"], alone: c("kit-courses.ts"), run: () => syncEnglishFirstCourse(db, id) },
  ];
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
  let failed = 0;
  const all: Parameters<typeof importPacks>[1] = [];
  for (const f of files) {
    const read = readPack(JSON.parse(readFileSync(f, "utf8")));
    if ("errors" in read) {
      failed++;
      console.warn(`  pack ${f}: ${read.errors.join("; ")}`);
    } else all.push(read);
  }
  const added = await importPacks(db, all, ownerId, (slug, e) => {
    failed++;
    console.warn(`  pack ${slug}: ${e instanceof Error ? e.message : String(e)}`);
  });
  console.log(`✓ question packs: ${added} new (${files.length} in content/packs${failed ? `, ${failed} skipped` : ""})`);
  return !failed;
}

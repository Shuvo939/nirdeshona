import "server-only";

import { createHash } from "node:crypto";

import { and, asc, eq, gt, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import { dhakaToday } from "@/lib/circulars/rules";
import { wantText } from "@/lib/tools/pack/model";
import { lessonIsPro } from "@/lib/courses/access-rules";
import { db } from "@/lib/db";
import {
  articles, categories, chapters, circulars, courseLessons, courseModules, courses, creditPacks, documents, exams, forumGroups, forumThreads, helpArticles, levels, notices, openings, packages, plans, questions, quoteAuthors, quotes, sathiAnswers, sections, specialDays, subjects, surveys,
} from "@/lib/db/schema";
import { autoTopics } from "@/lib/feed/auto-topics";
import { topicVocab } from "@/lib/feed/topics";
import { kitContent } from "@/lib/course-kit/all";
import { allLessons, rowKeyIn, type KitContent } from "@/lib/course-kit/content";
import { isKitId, kitSubject } from "@/lib/course-kit/kit";
import { builtinHome, builtinLessonPath } from "@/lib/courses/builtin";
import { lessonText } from "@/lib/ict/tutor-rules";
import { quotePath } from "@/lib/quotes/path";

import type { Connector, Doc } from "./types";

/* Content in the database. Each `read` keeps to the rules of the page that shows it: a draft never comes back. */

const only = (col: AnyPgColumn, refs: string[] | null): SQL | undefined => (refs ? inArray(col, refs) : undefined);
/** Both languages of something with nameBn / nameEn; a missing English one falls back to the Bangla. */
const both = (make: (bn: boolean) => Omit<Doc, "locale">): Doc[] => [{ ...make(true), locale: "bn" }, { ...make(false), locale: "en" }];
const lang = (l: string) => (l === "en" ? ("en" as const) : ("bn" as const));
const day = (d: string | null) => (d ? new Date(`${d}T23:59:59+06:00`) : null);
const join = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join("\n");
const dots = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(" · ") || null;
const one = <T>(rows: T[], id: (r: T) => string) => new Map(rows.map((r) => [id(r), r]));

/** Levels and subjects by id: small, read once a run. */
export async function syllabusNames() {
  const [l, s] = await Promise.all([db.select().from(levels), db.select().from(subjects)]);
  return { level: one(l, (r) => r.id), subject: one(s, (r) => r.id) };
}
type Names = Awaited<ReturnType<typeof syllabusNames>>;
let names: { at: number; v: Promise<Names> } | null = null;
const syllabus = () => (names && Date.now() - names.at < 60_000 ? names.v : (names = { at: Date.now(), v: syllabusNames() }).v);

const article: Connector = {
  kind: "article", label: "Blog posts", tables: ["articles", "sections"], who: "Everybody, once published",
  read: async (refs) =>
    (
      await db
        .select({ id: articles.id, locale: articles.locale, title: articles.title, excerpt: articles.excerpt, body: articles.body, slug: articles.slug, section: sections.slug, category: categories.slug })
        .from(articles)
        .innerJoin(sections, eq(sections.id, articles.sectionId))
        .leftJoin(categories, eq(categories.id, articles.categoryId))
        .where(and(eq(articles.status, "published"), eq(sections.isActive, true), only(articles.id, refs)))
    ).map((a) => ({ ref: a.id, locale: lang(a.locale), alone: true, access: "all", title: a.title, sub: a.excerpt, body: a.body, path: `/${a.section}/${a.category ?? "general"}/${a.slug}` })),
};

const category: Connector = {
  kind: "category", label: "Blog topics", tables: ["categories"], who: "Everybody, while shown",
  read: async (refs) =>
    (
      await db.select({ c: categories, section: sections.slug }).from(categories).innerJoin(sections, eq(sections.id, categories.sectionId)).where(and(eq(categories.isActive, true), eq(sections.isActive, true), only(categories.id, refs)))
    ).flatMap(({ c, section }) => both((bn) => ({ ref: c.id, access: "all", title: bn ? c.nameBn : c.nameEn, sub: bn ? c.descriptionBn : c.descriptionEn, path: `/${section}/${c.slug}` }))),
  touches: async (refs) => [
    { kind: "article", refs: (await db.select({ id: articles.id }).from(articles).where(inArray(articles.categoryId, refs))).map((r) => r.id) },
    { kind: "quote", refs: (await db.select({ id: quotes.id }).from(quotes).where(inArray(quotes.categoryId, refs))).map((r) => r.id) },
    { kind: "document", refs: (await db.select({ id: documents.id }).from(documents).where(inArray(documents.categoryId, refs))).map((r) => r.id) },
  ],
};

const when = (d: Date, bn: boolean) => d.toLocaleString(bn ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
/** Name, subject, time, rules and address. The questions in it are never read here. */
const exam: Connector = {
  kind: "exam", label: "Exams", tables: ["exams"], who: "Everybody: name, subject, time and rules, never a question. Private quizzes and quizzes with a code: nobody",
  read: async (refs) => {
    const [rows, n] = await Promise.all([db.select().from(exams).where(and(inArray(exams.status, ["open", "scheduled"]), eq(exams.custom, false), isNull(exams.joinCode), isNull(exams.institutionId), only(exams.id, refs))), syllabus()]);
    return rows.map((e): Doc => {
      const [level, subject, bn] = [n.level.get(e.levelId ?? ""), n.subject.get(e.subjectId ?? ""), e.locale !== "en"];
      const minutes = bn ? `${e.durationMinutes.toLocaleString("bn-BD")} মিনিট` : `${e.durationMinutes} minutes`;
      const live = e.mode === "live";
      return {
        ref: e.id, locale: lang(e.locale), alone: true, access: "all", title: e.title, path: `/exams/${e.slug}`, level: level?.slug, subject: subject?.slug,
        sub: dots(bn ? level?.nameBn : level?.nameEn, bn ? subject?.nameBn : subject?.nameEn, minutes),
        body: join(
          e.description,
          live && (bn ? "লাইভ পরীক্ষা" : "Live exam"),
          e.startsAt && `${bn ? "শুরু" : "Starts"}: ${when(e.startsAt, bn)}`,
          e.endsAt && `${bn ? "শেষ" : "Ends"}: ${when(e.endsAt, bn)}`,
          `${bn ? "সময়" : "Time"}: ${minutes}`,
          Number(e.negativePerWrong) > 0 && (bn ? `ভুল উত্তরে ${Number(e.negativePerWrong).toLocaleString("bn-BD")} নম্বর কাটে` : `${Number(e.negativePerWrong)} marks off for a wrong answer`),
        ),
        startsAt: e.startsAt, endsAt: live ? e.endsAt : null,
      };
    });
  },
};

const course: Connector = {
  kind: "course", label: "Courses", tables: ["courses"], who: "Everybody, once published",
  read: async (refs) => {
    const [rows, n] = await Promise.all([db.select().from(courses).where(and(eq(courses.status, "published"), only(courses.id, refs))), syllabus()]);
    return rows.map((c) => ({
      ref: c.id, locale: lang(c.locale), alone: true, access: "all", title: c.title, sub: c.subtitle, body: join(c.description, ...((c.outcomes ?? []) as string[])), path: builtinHome(c.builtin) ?? `/courses/${c.slug}`,
      level: n.level.get(c.levelId ?? "")?.slug ?? (isKitId(c.builtin ?? "") ? "hsc" : null), subject: n.subject.get(c.subjectId ?? "")?.slug ?? kitSubject(c.builtin),
    }));
  },
  touches: async (refs) => [{ kind: "lesson", refs: (await db.select({ id: courseLessons.id }).from(courseLessons).where(inArray(courseLessons.courseId, refs))).map((r) => r.id) }],
};

/** A lesson of a built-in course has its words in its file; only its row says whether it is Pro. */
const lesson: Connector = {
  kind: "lesson", label: "Course lessons", tables: ["course_lessons", "course_modules"], who: "Previews and free lessons of the built-in courses: everybody. Free courses: members. Pro lessons: those who may open them",
  read: async (refs) => {
    const [rows, n] = await Promise.all([
      db
        .select({ l: courseLessons, c: { id: courses.id, slug: courses.slug, title: courses.title, locale: courses.locale, access: courses.access, builtin: courses.builtin, levelId: courses.levelId, subjectId: courses.subjectId }, module: courseModules.title })
        .from(courseLessons)
        .innerJoin(courses, eq(courses.id, courseLessons.courseId))
        .leftJoin(courseModules, eq(courseModules.id, courseLessons.moduleId))
        .where(and(eq(courses.status, "published"), only(courseLessons.id, refs))),
      syllabus(),
    ]);
    const kits = new Map<string, { content: KitContent; /** The row's key → the lesson now: a renamed one keeps its old row. */ lessons: Map<string, ReturnType<typeof allLessons>[number]> }>();
    for (const id of new Set(rows.map((r) => r.c.builtin ?? ""))) {
      if (!isKitId(id)) continue;
      const content = await kitContent(id, true);
      kits.set(id, { content, lessons: new Map(allLessons(content).map((x) => [rowKeyIn(content.kit, x.chapter, x.lesson), x])) });
    }
    const inKit = (builtin: string | null, rowKey: string | null) => {
      const k = kits.get(builtin ?? "");
      const found = rowKey ? k?.lessons.get(rowKey) : undefined;
      return k && found ? { ...found, content: k.content } : null;
    };
    const texts = new Map<string, string>();
    // A few at a time: a Worker opens at most six connections at once.
    const left = rows.flatMap(({ l, c }) => inKit(c.builtin, l.builtinKey) ?? []);
    await Promise.all(Array.from({ length: 5 }, async () => {
      for (let x = left.pop(); x; x = left.pop()) texts.set(`${x.content.kit.id}:${x.key}`, lessonText((await x.content.lesson(x.key)).blocks));
    }));
    return rows.map(({ l, c, module }): Doc => {
      const own = inKit(c.builtin, l.builtinKey);
      const open = l.preview || (!!c.builtin && !lessonIsPro(c.access, l));
      return {
        ref: l.id, locale: lang(c.locale), alone: true,
        access: open ? "all" : lessonIsPro(c.access, l) ? `course:${c.id}` : "member",
        title: l.title, sub: dots(c.title, module), body: own ? `${own.lesson.en}\n${texts.get(`${own.content.kit.id}:${own.key}`)}` : l.body,
        path: builtinLessonPath(c.builtin, l.builtinKey) ?? `/courses/${c.slug}`,
        level: n.level.get(c.levelId ?? "")?.slug ?? (own ? "hsc" : null), subject: n.subject.get(c.subjectId ?? "")?.slug ?? (own ? kitSubject(own.content.kit.id) : null), chapter: own?.chapter.slug,
      };
    });
  },
};

/** What the question bank holds, chapter by chapter. The questions themselves are asked for one by one, under the exam rules (lib/help/bank.ts). */
const chapter: Connector = {
  kind: "chapter", label: "Syllabus chapters", tables: ["chapters", "levels", "subjects"], who: "Everybody: names and how many practice questions there are",
  read: async (refs) => {
    const [rows, counts, n] = await Promise.all([
      db.select().from(chapters).where(and(eq(chapters.hidden, false), only(chapters.id, refs))),
      db.select({ id: questions.chapterId, n: sql<number>`count(*)::int` }).from(questions).where(and(eq(questions.status, "active"), isNull(questions.parentId), refs ? inArray(questions.chapterId, refs) : undefined)).groupBy(questions.chapterId),
      syllabus(),
    ]);
    const has = new Map(counts.map((c) => [c.id, c.n]));
    return rows.flatMap((c) => {
      const s = n.subject.get(c.subjectId);
      const l = s && n.level.get(s.levelId);
      const q = has.get(c.id) ?? 0;
      if (!s || !l || s.hidden || l.hidden || !q) return [];
      return both((bn) => ({
        ref: c.id, access: "all", title: (bn ? c.nameBn : c.nameEn) || c.nameBn, sub: dots(bn ? l.nameBn : l.nameEn, bn ? s.nameBn : s.nameEn),
        body: bn ? `অনুশীলনের প্রশ্ন ${q.toLocaleString("bn-BD")}টি` : `${q} practice questions`, path: `/exams?level=${l.slug}&subject=${s.slug}`, level: l.slug, subject: s.slug, chapter: c.id,
      }));
    });
  },
};

const document: Connector = {
  kind: "document", label: "Documents", tables: ["documents"], who: "Everybody, once published",
  read: async (refs) =>
    (await db.select({ d: documents, category: categories.slug }).from(documents).leftJoin(categories, eq(categories.id, documents.categoryId)).where(and(eq(documents.status, "published"), only(documents.id, refs)))).flatMap(({ d, category: c }) =>
      both((bn) => ({ ref: d.id, access: "all", title: (bn ? d.titleBn : d.titleEn) || d.titleBn, sub: bn ? d.descriptionBn : d.descriptionEn, body: d.fileName, path: c ? `/documents/${c}` : "/documents" })),
    ),
};

const quote: Connector = {
  kind: "quote", label: "Quotes", tables: ["quotes"], who: "Everybody, once published",
  read: async (refs) =>
    (
      await db
        .select({ q: quotes, author: quoteAuthors, category: categories.slug })
        .from(quotes)
        .leftJoin(quoteAuthors, eq(quoteAuthors.id, quotes.authorId))
        .leftJoin(categories, eq(categories.id, quotes.categoryId))
        .where(and(eq(quotes.status, "published"), only(quotes.id, refs)))
    ).map(({ q, author, category: c }) => ({
      ref: q.id, locale: lang(q.locale), alone: true, access: "all", title: q.text, sub: dots((q.locale === "en" ? author?.nameEn : author?.nameBn) ?? q.author, q.source), body: join(q.meaning, q.tags.join(" "), author?.nameBn, author?.nameEn), path: quotePath(c, q.no),
    })),
};

const quoteAuthor: Connector = {
  kind: "quote-author", label: "Authors of quotes", tables: ["quote_authors"], who: "Everybody, once they have a published quote",
  read: async (refs) =>
    (
      await db.select().from(quoteAuthors).where(and(isNull(quoteAuthors.mergedInto), sql`exists (select 1 from ${quotes} where ${quotes.authorId} = ${quoteAuthors.id} and ${quotes.status} = 'published')`, only(quoteAuthors.id, refs)))
    ).flatMap((a) => both((bn) => ({ ref: a.id, access: "all", title: (bn ? a.nameBn : a.nameEn) || a.nameBn, sub: bn ? "লেখক" : "Author", body: join(bn ? a.bioBn : a.bioEn, ...(a.aliases ?? [])), path: `/quotes/authors/${a.slug}` }))),
  touches: async (refs) => [{ kind: "quote", refs: (await db.select({ id: quotes.id }).from(quotes).where(inArray(quotes.authorId, refs))).map((r) => r.id) }],
};

const group: Connector = {
  kind: "group", label: "Groups", tables: ["forum_groups"], who: "Everybody, while open",
  read: async (refs) =>
    (await db.select().from(forumGroups).where(and(eq(forumGroups.active, true), only(forumGroups.id, refs)))).flatMap((g) =>
      both((bn) => ({ ref: g.id, access: "all", title: bn ? g.nameBn : g.nameEn, sub: bn ? g.descriptionBn : g.descriptionEn, body: bn ? g.rulesBn : g.rulesEn, path: `/community/groups/${g.slug}` })),
    ),
  touches: async (refs) => [{ kind: "post", refs: (await db.select({ id: forumThreads.id }).from(forumThreads).where(inArray(forumThreads.groupId, refs))).map((r) => r.id) }],
};

/** Members' own words: found and linked to, never told as a fact, and without who wrote them. */
const post: Connector = {
  kind: "post", label: "Posts of members", tables: ["forum_threads"], who: "Everybody, in open groups. Hidden and deleted ones, and closed groups: nobody",
  read: async (refs) =>
    (
      await db
        .select({ id: forumThreads.id, body: forumThreads.body, tags: forumThreads.tags, locale: forumThreads.locale, slug: forumGroups.slug, nameBn: forumGroups.nameBn, nameEn: forumGroups.nameEn })
        .from(forumThreads)
        .leftJoin(forumGroups, eq(forumGroups.id, forumThreads.groupId))
        .where(and(eq(forumThreads.kind, "post"), isNull(forumThreads.deletedAt), inArray(forumThreads.status, ["open", "closed"]), or(isNull(forumThreads.groupId), eq(forumGroups.active, true)), only(forumThreads.id, refs)))
    ).map((p) => ({
      ref: p.id, locale: lang(p.locale), alone: true, access: "all", byMember: true, title: p.body.slice(0, 90), sub: p.locale === "en" ? p.nameEn : p.nameBn, body: join(p.body, p.tags.join(" ")), path: p.slug ? `/community/groups/${p.slug}/posts/${p.id}` : `/community/posts/${p.id}`,
    })),
};

const circular: Connector = {
  kind: "circular", label: "Circulars", tables: ["circulars"], who: "Everybody, once published",
  read: async (refs) => {
    const [rows, n] = await Promise.all([db.select().from(circulars).where(and(eq(circulars.status, "published"), only(circulars.id, refs))), syllabus()]);
    return rows.flatMap((c) =>
      both((bn) => ({
        ref: c.id, access: "all", title: (bn ? c.titleBn : c.titleEn) || c.titleBn, sub: c.organization, body: join(c.summary, !!c.posts && `${bn ? "পদ" : "Posts"}: ${c.posts}`, c.eligibility, c.fee, !!c.papers?.photo && `${bn ? "ছবির মাপ" : "Photo size"}: ${wantText(c.papers.photo)}`, !!c.papers?.sign && `${bn ? "স্বাক্ষরের মাপ" : "Signature size"}: ${wantText(c.papers.sign)}`, c.applyUntil && `${bn ? "আবেদনের শেষ দিন" : "Apply by"}: ${c.applyUntil}`, c.examDate && `${bn ? "পরীক্ষা" : "Exam"}: ${c.examDate}`, c.examNote),
        path: `/circulars/${c.slug}`, level: n.level.get(c.levelId ?? "")?.slug, endsAt: day(c.examDate ?? c.applyUntil),
      })),
    );
  },
};

const notice: Connector = {
  kind: "notice", label: "Notices", tables: ["notices"], who: "Everybody, once published",
  read: async (refs) => (await db.select().from(notices).where(and(eq(notices.status, "published"), only(notices.id, refs)))).flatMap((x) => both((bn) => ({ ref: x.id, access: "all", title: (bn ? x.titleBn : x.titleEn) || x.titleBn, body: (bn ? x.bodyBn : x.bodyEn) || x.bodyBn, path: `/notices/${x.slug}` }))),
};

const survey: Connector = {
  kind: "survey", label: "Surveys", tables: ["surveys"], who: "Everybody, while open. Answers: nobody",
  read: async (refs) =>
    (await db.select().from(surveys).where(and(eq(surveys.status, "open"), only(surveys.id, refs))))
      .filter((x) => !x.closesOn || x.closesOn >= dhakaToday())
      .flatMap((x) => both((bn) => ({ ref: x.id, access: "all", title: (bn ? x.titleBn : x.titleEn) || x.titleBn, sub: bn ? "জরিপ" : "Survey", body: bn ? x.introBn : x.introEn, path: `/surveys/${x.slug}`, endsAt: day(x.closesOn) }))),
};

const opening: Connector = {
  kind: "opening", label: "Work with us", tables: ["openings"], who: "Everybody, while open. Applications: nobody",
  read: async (refs) =>
    (await db.select().from(openings).where(and(eq(openings.status, "open"), only(openings.id, refs)))).flatMap((x) =>
      both((bn) => ({ ref: x.id, access: "all", title: (bn ? x.titleBn : x.titleEn) || x.titleBn, sub: bn ? "নির্দেশনায় কাজ" : "Work at Nirdeshona", body: (bn ? x.summaryBn : x.summaryEn) || x.summaryBn, path: `/work-with-us/${x.slug}`, endsAt: day(x.applyUntil) })),
    ),
};

const help: Connector = {
  kind: "help", label: "Help centre", tables: ["help_articles"], who: "Everybody, once published",
  read: async (refs) =>
    (await db.select().from(helpArticles).where(and(eq(helpArticles.status, "published"), only(helpArticles.id, refs)))).map((h) => ({ ref: h.id, locale: lang(h.locale), alone: false, access: "all", title: h.title, sub: h.summary, body: join(h.body, h.keywords.join(" ")), path: `/help/${h.slug}` })),
};

const specialDay: Connector = {
  kind: "day", label: "Special days", tables: ["special_days"], who: "Everybody, while shown",
  read: async (refs) =>
    (await db.select().from(specialDays).where(and(eq(specialDays.hidden, false), only(specialDays.id, refs)))).flatMap((d) => both((bn) => ({ ref: d.id, access: "all", title: (bn ? d.titleBn : d.titleEn) || d.titleBn, sub: `${d.day}/${d.month}${d.year ? `/${d.year}` : ""}`, path: d.linkUrl?.startsWith("/") ? d.linkUrl : "/" }))),
};

const taka = (n: number, bn: boolean) => (bn ? `৳${n.toLocaleString("bn-BD")}` : `৳${n}`);
const plan: Connector = {
  kind: "plan", label: "Plans", tables: ["plans", "plan_features"], who: "Everybody, while sold. Disha reads the price itself live",
  read: async (refs) => (await db.select().from(plans).where(and(eq(plans.active, true), only(plans.id, refs)))).flatMap((p) => both((bn) => ({ ref: p.id, access: "all", title: bn ? p.nameBn : p.nameEn, sub: p.priceBdt ? taka(p.priceBdt, bn) : null, body: bn ? p.descriptionBn : p.descriptionEn, path: "/pricing" }))),
};
const pack: Connector = {
  kind: "package", label: "Packages", tables: ["packages"], who: "Everybody, while sold",
  read: async (refs) => (await db.select().from(packages).where(and(eq(packages.active, true), only(packages.id, refs)))).flatMap((p) => both((bn) => ({ ref: p.id, access: "all", title: bn ? p.nameBn : p.nameEn, sub: p.priceBdt ? taka(p.priceBdt, bn) : null, body: bn ? p.textBn : p.textEn, path: "/pricing" }))),
};
const creditPack: Connector = {
  kind: "credit-pack", label: "Credit packs", tables: ["credit_packs"], who: "Everybody, while sold",
  read: async (refs) => (await db.select().from(creditPacks).where(and(eq(creditPacks.active, true), only(creditPacks.id, refs)))).flatMap((p) => both((bn) => ({ ref: p.id, access: "all", title: bn ? p.nameBn : p.nameEn, sub: `${p.credits} ${bn ? "ক্রেডিট" : "credits"} · ${taka(p.priceBdt, bn)}`, path: "/pricing" }))),
};

/** What Disha keeps from earlier answers. Found by its own keys, not by this row; here so that a change reaches the public files. */
const learned: Connector = {
  kind: "learned", label: "Kept answers", tables: ["sathi_answers"], who: "Everybody, while in use. Written from a paid lesson: only by its own rule, never here",
  ids: async (after, n) => (await db.select({ id: sathiAnswers.id }).from(sathiAnswers).where(and(eq(sathiAnswers.status, "live"), isNull(sathiAnswers.trashedAt), isNull(sathiAnswers.access), after ? gt(sathiAnswers.id, after) : undefined)).orderBy(asc(sathiAnswers.id)).limit(n)).map((r) => r.id),
  read: async (refs) => {
    const [rows, vocab] = await Promise.all([db.select().from(sathiAnswers).where(and(eq(sathiAnswers.status, "live"), isNull(sathiAnswers.trashedAt), isNull(sathiAnswers.access), only(sathiAnswers.id, refs))), topicVocab()]);
    return rows.map((r) => {
      const about = autoTopics(`${r.question} ${r.answers[0] ?? ""}`.slice(0, 1500), vocab, r.question);
      // Written from a lesson of a built-in course ("eng2:m5/x").
      const from = r.basis.map((b) => /^([a-z0-9]+):([^/@]+)/.exec(b)).find((m) => m && isKitId(m[1]!));
      const first = (key: string) => about.find((t) => t.startsWith(key))?.slice(key.length) ?? null;
      return {
        ref: r.id, locale: lang(r.locale), alone: true, access: "all" as const, title: r.question, path: "/", core: r.source === "admin", endsAt: r.expiresAt,
        // Only the mark of it: the words themselves stay where they are.
        body: createHash("sha256").update(JSON.stringify([r.answers, r.forms, r.rule, r.sources, r.keys, r.keywords, r.aliases, r.checked, r.first, r.human])).digest("hex"),
        level: r.level ?? (from ? "hsc" : null), subject: r.subject ?? (from ? kitSubject(from[1]!) : r.kind === "study" ? first("sub:") : null),
        chapter: r.chapter ?? from?.[2],
      };
    });
  },
};

export const DB_CONNECTORS: Connector[] = [article, category, exam, course, lesson, chapter, document, quote, quoteAuthor, group, post, circular, notice, survey, opening, help, specialDay, plan, pack, creditPack, learned];

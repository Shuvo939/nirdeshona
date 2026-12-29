/*
 * Seed data.
 *   npm run db:seed          → base structure only (sections, categories, levels, subjects). Safe for production.
 *   npm run db:seed -- demo  → also a sample article, quote, documents and a practice exam (for development/testing).
 *   npm run db:seed -- content → the editorial starter content in scripts/content (articles, quotes, documents,
 *                                practice exams). Safe for production; runs on every deploy, only what changed (content/ledger.ts).
 *   npm run db:seed -- content all → the same, every part again, changed or not.
 * Idempotent: rows that already exist (same slug) are left alone.
 */
import { config } from "dotenv";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as s from "../src/lib/db/schema";

import { runParts } from "./content/ledger";
import { contentParts } from "./content/seed-content";

config({ path: ".env.local" });
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL missing");
let asked = 0;
const client = postgres(url, { max: 1, prepare: false, debug: () => void asked++ });
const db = drizzle(client, { schema: s, casing: "snake_case" });
const demo = process.argv.includes("demo");
const content = process.argv.includes("content");

const SECTIONS = [
  { slug: "education", kind: "knowledge", nameBn: "শিক্ষা", nameEn: "Education", taglineBn: "SSC, HSC, ভর্তি, ক্যারিয়ার, চাকরি ও বিদেশে উচ্চশিক্ষার নির্দেশনা", taglineEn: "Guidance for SSC, HSC, admission, careers, jobs and study abroad", icon: "GraduationCap", sort: 1, review: false,
    cats: [["ssc", "এসএসসি", "SSC"], ["hsc", "এইচএসসি", "HSC"], ["admission", "ভর্তি", "Admission"], ["career", "ক্যারিয়ার", "Career"], ["jobs", "চাকরি", "Jobs"], ["study-abroad", "বিদেশে উচ্চশিক্ষা", "Study abroad"]] },
  { slug: "health", kind: "knowledge", nameBn: "সুস্থতা", nameEn: "Wellbeing", taglineBn: "পুষ্টি, ফিটনেস, ত্বকের যত্ন ও সুস্থ জীবনযাপন", taglineEn: "Nutrition, fitness, skincare and healthy living", icon: "HeartPulse", sort: 2, review: true,
    cats: [["nutrition", "পুষ্টি", "Nutrition"], ["fitness", "ফিটনেস", "Fitness"], ["bmi-bmr", "BMI ও BMR", "BMI & BMR"], ["skincare", "ত্বকের যত্ন", "Skincare"], ["grooming", "গ্রুমিং", "Grooming"], ["reviews", "রিভিউ", "Reviews"]] },
  { slug: "perspective", kind: "knowledge", nameBn: "দৃষ্টিভঙ্গি", nameEn: "Perspective", taglineBn: "দুনিয়াকে বোঝা, প্রযুক্তিকে কাজে লাগানো এবং সময়ের সঙ্গে এগিয়ে চলা", taglineEn: "Understand the world, use technology, keep up with the times", icon: "Globe2", sort: 3, review: false,
    cats: [["technology", "প্রযুক্তি", "Technology"], ["digital", "ডিজিটাল জীবন", "Digital life"], ["ai", "এআই", "AI"], ["bangladesh", "বাংলাদেশ", "Bangladesh"], ["world", "বিশ্ব", "World"], ["society", "সমাজ", "Society"], ["politics", "রাজনীতি", "Politics"]] },
  { slug: "legal", kind: "knowledge", nameBn: "আইনি সহায়তা", nameEn: "Legal help", taglineBn: "জিডি, মামলা, জমি, পারিবারিক আইন ও আদালতের সাধারণ প্রক্রিয়া", taglineEn: "GD, cases, land, family law and basic court procedures", icon: "Scale", sort: 4, review: true,
    cats: [["gd", "জিডি", "GD"], ["case", "মামলা", "Cases"], ["land", "জমি ও দলিল", "Land & deeds"], ["family-law", "পারিবারিক আইন", "Family law"], ["police", "পুলিশ", "Police"], ["court", "আদালত", "Court"]] },
  { slug: "documents", kind: "resource", nameBn: "ডকুমেন্টস", nameEn: "Documents", taglineBn: "দরকারি ফরম, আবেদনপত্র ও টেমপ্লেট — এক জায়গায়", taglineEn: "Useful forms, applications and templates in one place", icon: "FileText", sort: 5, review: false,
    cats: [["government", "সরকারি", "Government"], ["career", "ক্যারিয়ার", "Career"], ["education", "শিক্ষা", "Education"]] },
  { slug: "quotes", kind: "quotes", nameBn: "বাণী", nameEn: "Quotes", taglineBn: "উক্তি, কবিতার পঙক্তি ও অনুপ্রেরণামূলক কথা", taglineEn: "Quotes, lines of poetry and words that inspire", icon: "Quote", sort: 6, review: false,
    cats: [["inspiration", "অনুপ্রেরণা", "Inspiration"], ["literature", "সাহিত্য", "Literature"], ["philosophy", "দর্শন", "Philosophy"], ["life", "জীবন", "Life"], ["parents", "মা-বাবা", "Mother & father"], ["friendship", "বন্ধুত্ব", "Friendship"], ["love", "ভালোবাসা", "Love"], ["success", "সফলতা ও পরিশ্রম", "Success & work"], ["time", "সময়", "Time"], ["learning", "শিক্ষা ও জ্ঞান", "Learning"], ["sorrow", "কষ্ট", "Sorrow"], ["patience", "ধৈর্য ও সাহস", "Patience & courage"], ["homeland", "দেশ ও ভাষা", "Country & language"], ["humanity", "মানবতা ও ন্যায়", "Humanity & justice"], ["faith", "বিশ্বাস ও প্রার্থনা", "Faith & prayer"], ["proverbs", "প্রবাদ ও খনার বচন", "Proverbs"]] },
  { slug: "blog", kind: "knowledge", nameBn: "ব্লগ", nameEn: "Blog", taglineBn: "পাঠক আর লেখকদের লেখা — ক্যারিয়ার, দক্ষতা, অনুপ্রেরণা আর জীবনের অভিজ্ঞতা", taglineEn: "Writing by our readers and writers — careers, skills, inspiration and life", icon: "PenLine", sort: 7, review: false,
    cats: [["career", "ক্যারিয়ার", "Career"], ["skills", "দক্ষতা", "Skills"], ["inspiration", "অনুপ্রেরণা", "Inspiration"], ["life", "জীবন ও ভাবনা", "Life & thoughts"], ["technology", "প্রযুক্তি", "Technology"], ["stories", "গল্প ও অভিজ্ঞতা", "Stories"]] },
] as const;

const LEVELS = [
  ["class-6", "ষষ্ঠ শ্রেণি", "Class 6"], ["class-7", "সপ্তম শ্রেণি", "Class 7"], ["class-8", "অষ্টম শ্রেণি", "Class 8"],
  ["ssc", "এসএসসি (৯ম–১০ম)", "SSC (Class 9–10)"], ["hsc", "এইচএসসি", "HSC"], ["admission", "বিশ্ববিদ্যালয় ভর্তি", "University admission"], ["job", "চাকরির পরীক্ষা", "Job exams"],
] as const;
/** Exams under a family level (admin › Syllabus adds their subjects and chapters). */
const CHILD_LEVELS = {
  job: [["bcs", "বিসিএস", "BCS"], ["bank-job", "ব্যাংক নিয়োগ", "Bank jobs"], ["primary-teacher", "প্রাথমিক শিক্ষক নিয়োগ", "Primary teacher recruitment"]],
  admission: [["du-admission", "ঢাকা বিশ্ববিদ্যালয় ভর্তি", "Dhaka University admission"], ["engineering-admission", "প্রকৌশল ভর্তি", "Engineering admission"], ["medical-admission", "মেডিকেল ভর্তি", "Medical admission"]],
} as const;
const SUBJECTS = [["bangla", "বাংলা", "Bangla"], ["english", "ইংরেজি", "English"], ["math", "গণিত", "Mathematics"], ["science", "বিজ্ঞান", "Science"], ["bgs", "বাংলাদেশ ও বিশ্বপরিচয়", "Bangladesh & Global Studies"], ["gk", "সাধারণ জ্ঞান", "General knowledge"], ["ict", "তথ্য ও যোগাযোগ প্রযুক্তি", "ICT"]] as const;

async function base() {
  await db.insert(s.sections).values(SECTIONS.map((sec) => ({ slug: sec.slug, kind: sec.kind, nameBn: sec.nameBn, nameEn: sec.nameEn, taglineBn: sec.taglineBn, taglineEn: sec.taglineEn, icon: sec.icon, sort: sec.sort, requiresExpertReview: sec.review }))).onConflictDoNothing();
  const sections = new Map((await db.select({ id: s.sections.id, slug: s.sections.slug, isActive: s.sections.isActive }).from(s.sections)).map((r) => [r.slug, r]));
  const cats = SECTIONS.flatMap((sec) => {
    const row = sections.get(sec.slug)!;
    // A section already merged into the blog keeps its row (for redirects) but gets no categories again.
    return row.isActive ? sec.cats.map(([slug, nameBn, nameEn], sort) => ({ sectionId: row.id, slug, nameBn, nameEn, sort })) : [];
  });
  if (cats.length) await db.insert(s.categories).values(cats).onConflictDoNothing();
  await db.insert(s.levels).values(LEVELS.map(([slug, nameBn, nameEn], sort) => ({ slug, nameBn, nameEn, sort }))).onConflictDoNothing();
  const levels = new Map((await db.select({ id: s.levels.id, slug: s.levels.slug }).from(s.levels)).map((l) => [l.slug, l.id]));
  await db.insert(s.subjects).values(LEVELS.flatMap(([level]) => SUBJECTS.map(([slug, nameBn, nameEn], sort) => ({ levelId: levels.get(level)!, slug, nameBn, nameEn, sort })))).onConflictDoNothing();
  await db.insert(s.levels).values(Object.entries(CHILD_LEVELS).flatMap(([parent, kids]) => kids.map(([slug, nameBn, nameEn], sort) => ({ slug, nameBn, nameEn, parentId: levels.get(parent)!, sort })))).onConflictDoNothing();
  console.log("✓ base structure");
}

/**
 * The old knowledge sections live in the blog as top-level categories (same as migration 0071, so
 * a fresh database ends up like production). Safe to run again: it only moves what is still out.
 */
const MERGE_INTO_BLOG = [
  `INSERT INTO "categories" ("section_id", "slug", "name_bn", "name_en", "description_bn", "description_en", "sort", "expert_review")
SELECT b."id", s."slug", s."name_bn", s."name_en", s."tagline_bn", s."tagline_en", s."sort" - 10, CASE WHEN s."slug" IN ('legal', 'health') THEN s."slug" END
FROM "sections" s CROSS JOIN "sections" b
WHERE b."slug" = 'blog' AND s."slug" IN ('education', 'perspective', 'legal', 'health')
ON CONFLICT ("section_id", "slug") DO NOTHING`,
  `UPDATE "categories" c SET
  "section_id" = b."id",
  "parent_id" = top."id",
  "slug" = CASE WHEN EXISTS (SELECT 1 FROM "categories" x WHERE x."section_id" = b."id" AND x."slug" = c."slug") THEN s."slug" || '-' || c."slug" ELSE c."slug" END,
  "expert_review" = top."expert_review"
FROM "sections" s, "sections" b, "categories" top
WHERE c."section_id" = s."id" AND s."slug" IN ('education', 'perspective', 'legal', 'health')
  AND b."slug" = 'blog' AND top."section_id" = b."id" AND top."slug" = s."slug" AND top."parent_id" IS NULL`,
  `UPDATE "articles" a SET "section_id" = b."id"
FROM "sections" s, "sections" b
WHERE a."section_id" = s."id" AND s."slug" IN ('education', 'perspective', 'legal', 'health') AND b."slug" = 'blog'`,
  `UPDATE "sections" SET "is_active" = false WHERE "slug" IN ('education', 'perspective', 'legal', 'health')`
];

async function mergeIntoBlog() {
  for (const q of MERGE_INTO_BLOG) await client.unsafe(q);
}

async function sectionCat(section: string, cat: string) {
  const [sec] = await db.select().from(s.sections).where(eq(s.sections.slug, section));
  const [c] = await db.select().from(s.categories).where(and(eq(s.categories.sectionId, sec.id), eq(s.categories.slug, cat)));
  return { sectionId: sec.id, categoryId: c.id };
}

async function demoContent() {
  const edu = await sectionCat("blog", "ssc");
  await db
    .insert(s.articles)
    .values({
      ...edu,
      locale: "bn",
      slug: "ssc-prostuti-porikolpona",
      title: "এসএসসি প্রস্তুতি: শেষ তিন মাসের পরিকল্পনা",
      excerpt: "সিলেবাস ভাগ করা, প্রতিদিনের রুটিন আর নিয়মিত মডেল টেস্ট — শেষ সময়ের প্রস্তুতি গোছানোর সহজ উপায়।",
      body: `## কেন পরিকল্পনা দরকার\n\nশেষ তিন মাসে সবচেয়ে বড় ভুল হলো সব বিষয় একসঙ্গে পড়তে যাওয়া। আগে সিলেবাসকে ছোট ছোট ভাগে ভাগ করুন।\n\n## তিন ধাপের পরিকল্পনা\n\n1. **প্রথম মাস — দুর্বল অধ্যায়:** প্রতিটি বিষয়ের যে অধ্যায়গুলো কম পারেন, সেগুলো আগে শেষ করুন।\n2. **দ্বিতীয় মাস — অনুশীলন:** প্রতিদিন অন্তত একটি সৃজনশীল প্রশ্ন সময় ধরে লিখুন।\n3. **তৃতীয় মাস — মডেল টেস্ট:** সপ্তাহে দুটি পূর্ণাঙ্গ মডেল টেস্ট দিন এবং ভুলগুলো আলাদা খাতায় লিখে রাখুন।\n\n## প্রতিদিনের রুটিন\n\n| সময় | কাজ |\n|---|---|\n| সকাল | গণিত বা কঠিন বিষয় |\n| দুপুর | মুখস্থ নির্ভর বিষয় |\n| রাত | দিনের পড়া রিভিশন ও MCQ |\n\n> ঘুম আর বিশ্রামও প্রস্তুতির অংশ — রাত জেগে পড়ার চেয়ে নিয়মিত পড়া বেশি কাজে দেয়।\n\nনিজেকে যাচাই করতে নির্দেশনার **পরীক্ষা** অংশে প্র্যাকটিস টেস্ট দিন।`,
      status: "published",
      publishedAt: new Date(),
      readingMinutes: 3,
    })
    .onConflictDoNothing();

  const q = await sectionCat("quotes", "literature");
  const existingQuote = await db.select().from(s.quotes).where(eq(s.quotes.author, "রবীন্দ্রনাথ ঠাকুর")).limit(1);
  if (existingQuote.length === 0) {
    await db.insert(s.quotes).values({ categoryId: q.categoryId, locale: "bn", text: "যদি তোর ডাক শুনে কেউ না আসে তবে একলা চলো রে।", author: "রবীন্দ্রনাথ ঠাকুর", source: "একলা চলো রে (১৯০৫)", status: "published" });
  }

  const gov = await sectionCat("documents", "government");
  await db
    .insert(s.documents)
    .values({
      categoryId: gov.categoryId,
      slug: "birth-registration-application",
      titleBn: "জন্ম নিবন্ধনের আবেদন (অনলাইন)",
      titleEn: "Birth registration application (online)",
      descriptionBn: "অনলাইনে আবেদন করতে সরকারি জন্ম ও মৃত্যু নিবন্ধন ওয়েবসাইট ব্যবহার করুন।",
      descriptionEn: "Apply online on the government's birth and death registration website.",
      sourceUrl: "https://bdris.gov.bd",
      status: "published",
    })
    .onConflictDoNothing();

  await demoExam();
  console.log("✓ demo content");
}

async function demoExam() {
  const [exists] = await db.select().from(s.exams).where(eq(s.exams.slug, "ssc-demo-practice"));
  if (exists) return;
  const [lvl] = await db.select().from(s.levels).where(eq(s.levels.slug, "ssc"));
  const [subj] = await db.select().from(s.subjects).where(and(eq(s.subjects.levelId, lvl.id), eq(s.subjects.slug, "gk")));
  const common = { levelId: lvl.id, subjectId: subj.id, status: "active" as const };
  const ids: string[] = [];

  const add = async (v: Omit<typeof s.questions.$inferInsert, "levelId" | "subjectId" | "status">) => {
    const [row] = await db.insert(s.questions).values({ ...common, ...v }).returning();
    return row;
  };

  // MCQ
  const q1 = await add({ type: "mcq_single", stem: "বাংলাদেশের জাতীয় ফুল কোনটি?", marks: 1, explanation: "শাপলা বাংলাদেশের জাতীয় ফুল।" });
  await db.insert(s.questionOptions).values([
    { questionId: q1.id, text: "গোলাপ", sort: 0 },
    { questionId: q1.id, text: "শাপলা", isCorrect: true, sort: 1 },
    { questionId: q1.id, text: "শিউলি", sort: 2 },
    { questionId: q1.id, text: "কদম", sort: 3 },
  ]);
  ids.push(q1.id);

  // True / false
  const q2 = await add({ type: "true_false", stem: "পানি ১০০° সেলসিয়াসে ফোটে (সমুদ্রপৃষ্ঠে, স্বাভাবিক চাপে)।", marks: 1 });
  await db.insert(s.questionOptions).values([
    { questionId: q2.id, text: "true", isCorrect: true, sort: 0 },
    { questionId: q2.id, text: "false", sort: 1 },
  ]);
  ids.push(q2.id);

  // Fill in the blank
  const q3 = await add({ type: "fill_blank", stem: "বাংলাদেশের রাজধানীর নাম ______।", marks: 1 });
  await db.insert(s.answerKeys).values({ questionId: q3.id, accepted: ["ঢাকা", "Dhaka"] });
  ids.push(q3.id);

  // Numeric
  const q4 = await add({ type: "numeric", stem: "একটি আয়তক্ষেত্রের দৈর্ঘ্য ১২ সেমি ও প্রস্থ ৫ সেমি। এর কর্ণের দৈর্ঘ্য কত সেমি?", marks: 2, explanation: "কর্ণ = √(১২² + ৫²) = √১৬৯ = ১৩ সেমি।" });
  await db.insert(s.answerKeys).values({ questionId: q4.id, numericValue: 13, tolerance: 0 });
  ids.push(q4.id);

  // Narration (hybrid: known forms by rule, others by AI)
  const q5 = await add({ type: "grammar", evaluation: "hybrid", language: "en", stem: 'Change the narration: He said to me, "I am busy now."', marks: 2 });
  await db.insert(s.answerKeys).values({
    questionId: q5.id,
    accepted: ["He told me that he was busy then.", "He told me that he was busy at that time."],
    patterns: ["^he (told me|said to me) that he was busy (then|at that time)$"],
  });
  await db.insert(s.rubrics).values({
    questionId: q5.id,
    modelAnswer: "He told me that he was busy then.",
    keyPoints: ["reporting verb 'said to' → 'told'", "'I am' → 'he was'", "'now' → 'then' / 'at that time'", "inverted commas removed, 'that' used"],
    criteria: [
      { name: "Reporting verb and connective", maxScore: 0.5 },
      { name: "Pronoun and tense change", maxScore: 1 },
      { name: "Time expression", maxScore: 0.5 },
    ],
  });
  ids.push(q5.id);

  // Creative (সৃজনশীল): stimulus + parts ক/খ/গ/ঘ
  const stim = await add({
    type: "creative",
    evaluation: "ai",
    stem: "**উদ্দীপক:** রহিমদের গ্রামের পাশের নদীতে প্রতি বছর বর্ষায় পানি বেড়ে যায়। কয়েক বছর ধরে নদীর পাড়ের গাছ কেটে ফেলায় পাড় ভাঙছে দ্রুত। গ্রামের তরুণরা মিলে পাড়ে গাছ লাগানো এবং বাঁধ মেরামতের উদ্যোগ নিল।",
    marks: 10,
  });
  const parts = [
    { label: "ক", stem: "নদীভাঙন কী?", marks: 1, criteria: [{ name: "জ্ঞান", maxScore: 1 }], model: "নদীর স্রোত ও পানির চাপে নদীর পাড়ের মাটি ক্ষয়ে ধসে পড়াকে নদীভাঙন বলে।" },
    { label: "খ", stem: "গাছ কাটার ফলে নদীর পাড় দ্রুত ভাঙে কেন? ব্যাখ্যা করো।", marks: 2, criteria: [{ name: "জ্ঞান", maxScore: 1 }, { name: "অনুধাবন", maxScore: 1 }], model: "গাছের শিকড় মাটি আঁকড়ে ধরে রাখে। গাছ কেটে ফেললে মাটি আলগা হয়ে যায়, ফলে স্রোতের আঘাতে পাড় দ্রুত ক্ষয়ে যায়।" },
    { label: "গ", stem: "উদ্দীপকের তরুণদের উদ্যোগটি কীভাবে গ্রামের বন্যা ও ভাঙনের ক্ষতি কমাতে পারে? প্রয়োগ করে দেখাও।", marks: 3, criteria: [{ name: "জ্ঞান", maxScore: 1 }, { name: "অনুধাবন", maxScore: 1 }, { name: "প্রয়োগ", maxScore: 1 }], model: "পাড়ে গাছ লাগালে শিকড় মাটি ধরে রাখে, ভাঙন কমে। বাঁধ মেরামত করলে বর্ষার অতিরিক্ত পানি গ্রামে ঢুকতে পারে না। ফলে ঘরবাড়ি, ফসল ও রাস্তার ক্ষতি কমে।" },
    { label: "ঘ", stem: "\"শুধু বাঁধ নয়, সচেতনতাই নদীভাঙন রোধের স্থায়ী সমাধান\" — উক্তিটি উদ্দীপকের আলোকে মূল্যায়ন করো।", marks: 4, criteria: [{ name: "জ্ঞান", maxScore: 1 }, { name: "অনুধাবন", maxScore: 1 }, { name: "প্রয়োগ", maxScore: 1 }, { name: "উচ্চতর দক্ষতা", maxScore: 1 }], model: "বাঁধ সাময়িক সুরক্ষা দেয়, কিন্তু মানুষ যদি পাড়ের গাছ কাটা বন্ধ না করে, অপরিকল্পিত বালু উত্তোলন চালিয়ে যায়, তবে ভাঙন আবার শুরু হবে। উদ্দীপকে গাছ কাটার কারণেই ভাঙন বেড়েছে। তাই গাছ রক্ষা, বনায়ন ও সচেতনতা দীর্ঘমেয়াদে বেশি কার্যকর; বাঁধ তার সহায়ক। উক্তিটি যথার্থ, তবে সচেতনতার সঙ্গে অবকাঠামোও প্রয়োজন।" },
  ];
  let i = 0;
  for (const p of parts) {
    const part = await add({ type: "written", evaluation: "ai", parentId: stim.id, partLabel: p.label, sort: i++, stem: p.stem, marks: p.marks });
    await db.insert(s.rubrics).values({ questionId: part.id, modelAnswer: p.model, criteria: p.criteria });
  }
  ids.push(stim.id);

  const [exam] = await db
    .insert(s.exams)
    .values({
      slug: "ssc-demo-practice",
      title: "এসএসসি প্র্যাকটিস টেস্ট (ডেমো)",
      description: "MCQ, সত্য/মিথ্যা, শূন্যস্থান, গাণিতিক, Narration ও সৃজনশীল — সব ধরনের প্রশ্নের নমুনা।",
      mode: "practice",
      status: "open",
      levelId: lvl.id,
      subjectId: subj.id,
      durationMinutes: 30,
      shuffleQuestions: false,
    })
    .returning();
  await db.insert(s.examQuestions).values(ids.map((questionId, sort) => ({ examId: exam.id, questionId, sort })));
}

async function main() {
  const structure = async () => {
    await base();
    await mergeIntoBlog();
  };
  if (!content || demo) await structure();
  if (demo) await demoContent();
  if (content) await runParts(db, [...(demo ? [] : [{ name: "structure", from: [], alone: ["scripts/seed.ts"], run: structure }]), ...(await contentParts(db))], process.argv.includes("all"), () => asked);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
    console.log(`${asked} database queries`);
  });

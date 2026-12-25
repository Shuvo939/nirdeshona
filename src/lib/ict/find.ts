import type { CourseCard } from "@/lib/courses";
import { formatNumber, type Locale } from "@/lib/i18n/config";

import { ALL_LESSONS, CHAPTERS, totals } from "./content";

/**
 * Finding the HSC ICT course by name. The course is code-defined (not a `courses` row), so the
 * course list, site search and the admin's course list ask here instead of the database.
 */

/** Every way people write the course's name (Bangla and English, with and without "HSC"). */
const NAMES = [
  "hsc ict",
  "ict",
  "এইচএসসি আইসিটি",
  "আইসিটি",
  "এইচএসসি",
  "hsc",
  "তথ্য ও যোগাযোগ প্রযুক্তি",
  "তথ্য যোগাযোগ প্রযুক্তি",
  "information and communication technology",
  "information & communication technology",
];

const norm = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s\-_/·.,]+/g, " ")
    .trim();

/** True when the query names the course: "ict", "HSC ICT", "এইচএসসি আইসিটি", "আইসিটি কোর্স"… */
export function namesIct(query: string): boolean {
  const q = norm(query);
  if (q.length < 2) return false;
  // Ignore the generic words around the name ("course", "কোর্স", "class 12").
  const core = q.replace(/\b(course|courses|class|lesson|lessons)\b|কোর্স|ক্লাস|পাঠ|বই/g, " ").replace(/\s+/g, " ").trim() || q;
  const words = ` ${core} `;
  return NAMES.some((n) => {
    if (n === core || (core.length >= 3 && n.startsWith(core))) return true;
    // English names as whole words ("dictionary" is not "ict"); Bangla ones also with a suffix ("আইসিটির").
    return /[a-z]/.test(n) ? words.includes(` ${n} `) : core.includes(n);
  });
}

export type IctHit = { id: string; title: string; snippet: string; path: string };

/** The course itself (when the query names it), then chapters and lessons whose titles match. */
export function findIct(query: string, locale: Locale, limit = 6): IctHit[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const bn = locale === "bn";
  const hits: IctHit[] = [];
  if (namesIct(query)) {
    hits.push({
      id: "ict",
      title: bn ? "এইচএসসি আইসিটি (HSC ICT)" : "HSC ICT",
      snippet: bn
        ? `${formatNumber(totals.chapters, locale)} অধ্যায়, ${formatNumber(totals.lessons, locale)}টি পাঠ, ভার্চুয়াল ল্যাব আর ব্রাউজারেই C, Python, SQL, HTML`
        : `${totals.chapters} chapters, ${totals.lessons} lessons, virtual labs and C, Python, SQL, HTML in the browser`,
      path: "/ict",
    });
  }
  const has = (...texts: string[]) => texts.some((t) => norm(t).includes(q));
  for (const c of CHAPTERS) {
    if (hits.length >= limit) break;
    if (has(c.title, c.en)) hits.push({ id: `ict-ch${c.n}`, title: c.title, snippet: `HSC ICT · ${bn ? "অধ্যায়" : "Chapter"} ${c.n}`, path: `/ict/${c.slug}` });
  }
  for (const c of CHAPTERS) {
    for (const l of c.lessons) {
      if (hits.length >= limit) return hits;
      if (has(l.title, l.en)) hits.push({ id: `ict-ch${c.n}-${l.slug}`, title: l.title, snippet: `HSC ICT · ${c.title}`, path: `/ict/${c.slug}/${l.slug}` });
    }
  }
  return hits.slice(0, limit);
}

/** The HSC ICT course as a course-list card (shelf "school", level "intermediate"). */
export function ictCourseCard(locale: Locale): CourseCard {
  const bn = locale === "bn";
  return {
    id: "ict",
    slug: "ict",
    path: "/ict",
    title: bn ? "এইচএসসি আইসিটি (HSC ICT)" : "HSC ICT",
    subtitle: bn
      ? `NCTB-এর ${formatNumber(totals.chapters, locale)} অধ্যায়, ভার্চুয়াল ল্যাব, কোডিং চ্যালেঞ্জ আর ব্রাউজারেই C, Python, SQL, HTML চালানো।`
      : `All ${totals.chapters} NCTB chapters, virtual labs, coding challenges and C, Python, SQL, HTML running in the browser.`,
    coverKey: null,
    difficulty: "intermediate",
    instructor: bn ? "নির্দেশনা টিম" : "Nirdeshona team",
    lessons: ALL_LESSONS.length,
    minutes: totals.minutes,
    students: 0,
    rating: null,
    reviews: 0,
    levelBn: "এইচএসসি",
    levelEn: "HSC",
    subjectBn: "তথ্য ও যোগাযোগ প্রযুক্তি",
    subjectEn: "ICT",
    featured: true,
    category: "school",
  };
}

/** Whether the ICT card belongs in a course list with these filters. */
export function ictInList(f: { difficulty?: string; category?: string; q?: string }, locale: Locale): boolean {
  if (f.category && f.category !== "school") return false;
  if (f.difficulty && f.difficulty !== "intermediate") return false;
  return !f.q || findIct(f.q, locale, 1).length > 0;
}

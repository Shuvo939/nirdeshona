import { formatNumber, type Locale } from "@/lib/i18n/config";

import { getDict } from "@/lib/i18n/dict";

import { CHAPTERS, totals } from "./content";
import { ICT_COURSE_SLUG } from "./course-rows";
import { labEntries, matchIct } from "./find-index";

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

/** The course itself (when the query names it), chapters by title, then lessons, labs and challenges by title, terms and text. */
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
      path: `/courses/${ICT_COURSE_SLUG}`,
    });
  }
  const has = (...texts: string[]) => texts.some((t) => norm(t).includes(q));
  for (const c of CHAPTERS) {
    if (hits.length >= limit) break;
    if (has(c.title, c.en)) hits.push({ id: `ict-ch${c.n}`, title: c.title, snippet: `HSC ICT · ${bn ? "অধ্যায়" : "Chapter"} ${c.n}`, path: `/ict/${c.slug}` });
  }
  const L = getDict(locale).ict;
  const kinds = { lesson: null, lab: bn ? "ল্যাব" : "Lab", challenge: bn ? "কোডিং চ্যালেঞ্জ" : "Coding challenge" };
  for (const { entry, head } of matchIct(query, labEntries(L.labNames))) {
    if (hits.length >= limit) break;
    const chapter = CHAPTERS.find((c) => c.n === entry.chapter);
    hits.push({ id: entry.id, title: entry.title, snippet: ["HSC ICT", kinds[entry.kind], head, chapter?.title].filter(Boolean).join(" · "), path: entry.path });
  }
  return hits.slice(0, limit);
}

/** For the search inside the course: more hits, and what kind each is. */
export function findInCourse(query: string, locale: Locale, limit = 30) {
  if (norm(query).length < 2) return [];
  return matchIct(query, labEntries(getDict(locale).ict.labNames))
    .slice(0, limit)
    .map(({ entry, head }) => ({ id: entry.id, kind: entry.kind, chapter: entry.chapter, title: entry.title, head, path: entry.path }));
}

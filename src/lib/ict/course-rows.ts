import { CHAPTERS, lessonKey, rowKey } from "./content";

/*
 * HSC ICT as rows of the course system: the course, one module per chapter, one lesson per lesson.
 * The content seed (scripts/content/kit-courses.ts) keeps the database in step with this on every
 * deploy, so enrolment, progress, reviews and certificates work exactly as for any other course.
 */

export const ICT_COURSE_SLUG = "hsc-ict";
export const ICT_BUILTIN = "ict";

export const ictCourseRow = {
  slug: ICT_COURSE_SLUG,
  builtin: ICT_BUILTIN,
  locale: "bn",
  title: "এইচএসসি আইসিটি (HSC ICT)",
  subtitle: `NCTB পাঠ্যবইয়ের ছয় অধ্যায় — পাঠ, ভার্চুয়াল ল্যাব, ব্রাউজারেই C, Python, SQL, HTML, কোডিং চ্যালেঞ্জ, অধ্যায় টেস্ট আর মডেল টেস্ট।`,
  description: [
    "একাদশ–দ্বাদশ শ্রেণির **তথ্য ও যোগাযোগ প্রযুক্তি** পাঠ্যবইয়ের ছয় অধ্যায় এক কোর্সে।",
    "",
    "প্রতিটি পাঠে ধারণা, বাস্তব উদাহরণ, চিত্র আর নানা ধরনের যাচাই প্রশ্ন। সংখ্যা পদ্ধতি, লজিক গেট, নেটওয়ার্ক, HTML, C প্রোগ্রামিং আর ডেটাবেজ শেখো ভার্চুয়াল ল্যাবে নিজে হাতে করে — কোড চলে তোমার ব্রাউজারেই।",
    "",
    "অধ্যায় শেষে সৃজনশীল প্রশ্ন, অধ্যায় টেস্ট আর পুরো সিলেবাসের মডেল টেস্ট দিয়ে প্রস্তুতি যাচাই করো।",
  ].join("\n"),
  outcomes: [
    "পাঠ্যবইয়ের প্রতিটি অধ্যায়ের ধারণা বুঝে MCQ ও সৃজনশীল প্রশ্নের উত্তর দিতে পারবে",
    "সংখ্যা পদ্ধতির রূপান্তর, বাইনারি যোগ-বিয়োগ আর বুলিয়ান সরলীকরণ নিজে করতে পারবে",
    "লজিক গেট দিয়ে সার্কিট বানিয়ে সত্যক সারণি মেলাতে পারবে",
    "HTML দিয়ে ওয়েবপেজ, C দিয়ে প্রোগ্রাম আর SQL দিয়ে ডেটাবেজের কাজ করতে পারবে",
  ],
  requirements: ["এসএসসি পর্যায়ের সাধারণ গণিত", "একটি ফোন বা কম্পিউটার — আর কিছু ইনস্টল করতে হবে না"],
  category: "hsc" as const,
  difficulty: "intermediate" as const,
};

export type IctModuleRow = { builtinKey: string; title: string; sort: number };
export type IctLessonRow = { builtinKey: string; moduleKey: string; title: string; minutes: number; sort: number; body: string };

export function ictModuleRows(): IctModuleRow[] {
  const bn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
  return CHAPTERS.map((c, i) => ({ builtinKey: `ch${c.n}`, title: `অধ্যায় ${bn(c.n)}: ${c.title}`, sort: i }));
}

export function ictLessonRows(): IctLessonRow[] {
  let sort = 0;
  return CHAPTERS.flatMap((c) =>
    c.lessons.map((l) => ({
      builtinKey: rowKey(c, l),
      moduleKey: `ch${c.n}`,
      title: l.title,
      minutes: l.minutes,
      sort: sort++,
      // A short text for search and the course page; the lesson itself is rendered from code.
      body: [`*${l.en}*`, "", ...l.objectives.map((o) => `- ${o}`)].join("\n"),
    })),
  );
}

/** "ch3/conversion" → the lesson's page inside the course player. */
export function ictLessonPath(builtinKey: string): string | null {
  const [ch, slug] = builtinKey.split("/");
  const chapter = CHAPTERS.find((c) => `ch${c.n}` === ch);
  const lesson = chapter?.lessons.find((l) => (l.row ?? l.slug) === slug);
  if (!chapter || !lesson) return null;
  return `/ict/${chapter.slug}/${lesson.slug}`;
}

/** Course row key → the lesson key the HSC ICT code uses ("ch1/vr-ai-robotics" → "ch1/virtual-reality"). */
export function lessonKeyOfRow(builtinKey: string): string {
  const [ch, slug] = builtinKey.split("/");
  const chapter = CHAPTERS.find((c) => `ch${c.n}` === ch);
  const lesson = chapter?.lessons.find((l) => (l.row ?? l.slug) === slug);
  return chapter && lesson ? lessonKey(chapter, lesson) : builtinKey;
}

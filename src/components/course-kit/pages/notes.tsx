import type { Metadata } from "next";

import { CourseColumns } from "@/components/course-kit/course-right";
import { NotesView } from "@/components/course-kit/notes";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import type { KitContent, Unit } from "@/lib/course-kit/content";
import { kitMeta } from "@/lib/course-kit/meta";
import { NOTES_SLUG } from "@/lib/course-kit/notes";
import type { Locale } from "@/lib/i18n/config";
import { NOTES } from "@/lib/i18n/course-notes";
import { href } from "@/lib/utils";

/** A chapter on one page, to read or print: a static page; the lines come from the course's study sheet in the browser, Pro lessons left out. */
export function KitNotes({ course, unit, lang }: { course: KitContent; unit: Unit; lang: Locale }) {
  const t = NOTES[lang];
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-4xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={`${unit.title}: ${t.title}`} text={t.text} />
        <NotesView key={unit.n} chapter={unit.n} title={unit.title} course={course.labels(lang).name} locale={lang} />
        <Link href={href(lang, `${course.kit.path}/${unit.slug}`)} className="mt-4 inline-flex h-11 items-center rounded-full border border-border bg-card px-5 text-sm font-semibold">
          {t.back}
        </Link>
      </div>
    </CourseColumns>
  );
}

export const notesMeta = (course: KitContent, unit: Unit, lang: string): Metadata => {
  const t = NOTES[lang === "en" ? "en" : "bn"];
  // The page itself holds no text of the course (it comes with the learner), so search engines are sent to the chapter and its lessons instead.
  return { ...kitMeta(course, lang, `/${unit.slug}/${NOTES_SLUG}`, `${unit.title}: ${t.title} — ${course.labels("en").name}`, t.text), robots: { index: false, follow: true } };
};

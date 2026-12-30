import { CourseColumns } from "@/components/course-kit/course-right";
import { UnitList } from "@/components/course-kit/unit-order";
import { PageHero } from "@/components/ui/page-hero";
import type { KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";

import { unitRows } from "./home";

/** One part of a course on its own page: the book's units, in the order of the learner's exam year. */
export function KitPart({ course, id, lang }: { course: KitContent; id: string; lang: Locale }) {
  const part = course.kit.parts!.find((p) => p.id === id)!;
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={part[lang].title} text={part[lang].text} />
        <UnitList rows={unitRows(course, lang)} part={id} title={part[lang].title} done={course.labels(lang).app.doneOf} locale={lang} />
      </div>
    </CourseColumns>
  );
}

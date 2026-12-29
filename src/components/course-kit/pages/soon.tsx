import { PageHero } from "@/components/ui/page-hero";
import type { KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

import { CourseColumns } from "../course-right";

/** A section of the course that is still being made: says so plainly, instead of a missing page. */
export function KitSoon({ course, lang, title, text }: { course: KitContent; lang: Locale; title: string; text: string }) {
  const L = course.labels(lang);
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={title} text={text} crumbs={[{ label: L.title, href: href(lang, course.kit.path) }, { label: title }]} />
        <p className="rounded-3xl bg-card p-8 text-center font-semibold shadow-soft">{L.soon}</p>
      </div>
    </CourseColumns>
  );
}

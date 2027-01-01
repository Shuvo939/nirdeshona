import { Sprint } from "@/components/course-kit/sprint";
import { ToolGate } from "@/components/course-kit/tool-gate";
import { PageHero } from "@/components/ui/page-hero";
import type { KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";

import { CourseColumns } from "../course-right";

/** The challenge of a course that has none written for it: short questions of its lessons against the clock. */
export function KitChallenges({ course, lang }: { course: KitContent; lang: Locale }) {
  const L = course.labels(lang);
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={L.challenges} text={L.challengesText} />
        <ToolGate course={course} tool="challenges" locale={lang}>
          <Sprint locale={lang} />
        </ToolGate>
      </div>
    </CourseColumns>
  );
}

import { CourseColumns } from "@/components/course-kit/course-right";
import { PlanView } from "@/components/course-kit/plan";
import { PageHero } from "@/components/ui/page-hero";
import { kitContent } from "@/lib/course-kit/all";
import type { KitContent } from "@/lib/course-kit/content";
import { planCourse } from "@/lib/course-kit/plan-course";
import type { Locale } from "@/lib/i18n/config";
import { PLAN } from "@/lib/i18n/course-plan";

/** The study plan: one static page; what it says to a learner is reckoned in their browser (lib/course-kit/plan.ts). */
export async function KitPlan({ course, lang }: { course: KitContent; lang: Locale }) {
  const t = PLAN[lang];
  const pair = course.pair ? await kitContent(course.pair) : null;
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={t.title} text={t.text} />
        <PlanView course={planCourse(course, lang)} pair={pair ? planCourse(pair, lang) : null} locale={lang} />
      </div>
    </CourseColumns>
  );
}

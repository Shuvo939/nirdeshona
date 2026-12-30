import { AppList, AppRow, GroupTitle, RowIcon } from "@/components/course-kit/app-list";
import { CourseColumns } from "@/components/course-kit/course-right";
import { ToolGate } from "@/components/course-kit/tool-gate";
import { FlaskConical } from "@/components/icons";
import { Lab } from "@/components/ict/lab";
import { PageHero } from "@/components/ui/page-hero";
import type { KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";
import type { LabId } from "@/lib/ict/types";
import { href } from "@/lib/utils";

/** Every lab of a course that is ready. */
export function KitLabs({ course, lang }: { course: KitContent; lang: Locale }) {
  const L = course.labels(lang);
  const base = href(lang, course.kit.path);
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={L.labs} text={L.labsText} />
        <AppList>
          {course.homeLabs.map((id) => (
            <AppRow key={id} href={`${base}/lab/${id}`} lead={<RowIcon><FlaskConical /></RowIcon>} title={L.labNames[id]} sub={L.labText[id]} wrap />
          ))}
        </AppList>
      </div>
    </CourseColumns>
  );
}

/** One lab, full width, with the lessons that use it. */
export function KitLab({ course, id, lang }: { course: KitContent; id: LabId; lang: Locale }) {
  const L = course.labels(lang);
  const base = href(lang, course.kit.path);
  const uses = course.units.flatMap((u) => u.lessons.filter((l) => l.labs.includes(id)).map((l) => ({ u, l })));
  return (
    <div data-course-col>
      <PageHero compact title={L.labNames[id]} text={L.labText[id]} />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-12 pt-2">
        <ToolGate course={course} tool="labs" locale={lang}>
          <Lab id={id} locale={lang} L={L} />
        </ToolGate>
        <section>
          <GroupTitle>{L.lessons}</GroupTitle>
          <AppList>
            {uses.map(({ u, l }) => (
              <AppRow key={l.slug} href={`${base}/${u.slug}/${l.slug}`} title={l.title} sub={u.title} />
            ))}
          </AppList>
        </section>
      </div>
    </div>
  );
}

import type { ReactNode } from "react";

import { CourseDeskBar, CourseHeader, CourseSideBar } from "@/components/course-kit/course-shell";
import { KitProvider } from "@/components/course-kit/kit-context";
import { CourseMeProvider } from "@/components/course-kit/me";
import { CoursePrefsProvider } from "@/components/course-kit/prefs";
import { VisitMark } from "@/components/feed/visit-mark";
import { SideShell } from "@/components/ui/side-shell";
import { outlineOf, type KitContent } from "@/lib/course-kit/content";
import { isLocale } from "@/lib/i18n/config";

/** The player around every page of a course: its header, the lessons at the left and the bars. `topics`: what opening it says of the reader's interests. */
export function KitPlayer({ course, lang, topics, children }: { course: KitContent; lang: string; topics: string[]; children: ReactNode }) {
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <KitProvider id={course.kit.id}>
      <CourseMeProvider outline={outlineOf(course)}>
        <CoursePrefsProvider>
          <VisitMark topics={topics} />
          <CourseHeader course={course} locale={locale} />
          <SideShell sidebar={<CourseSideBar course={course} locale={locale} />} label={course.labels(locale).shell.contentsTitle} footer={<CourseDeskBar course={course} locale={locale} />}>
            <main id="main" className="course-ui nd-phone-edge flex flex-1 flex-col pb-20 sm:pb-0 [&>*]:w-full">
              {children}
            </main>
          </SideShell>
        </CoursePrefsProvider>
      </CourseMeProvider>
    </KitProvider>
  );
}

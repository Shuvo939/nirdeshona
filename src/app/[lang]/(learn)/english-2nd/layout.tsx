import { CourseDeskBar, CourseHeader, CourseSideBar } from "@/components/course-kit/course-shell";
import { VisitMark } from "@/components/feed/visit-mark";
import { KitProvider } from "@/components/course-kit/kit-context";
import { CourseMeProvider } from "@/components/course-kit/me";
import { CoursePrefsProvider } from "@/components/course-kit/prefs";
import { SideShell } from "@/components/ui/side-shell";
import { kitContent } from "@/lib/course-kit/all";
import { outlineOf } from "@/lib/course-kit/content";
import { isLocale } from "@/lib/i18n/config";

/**
 * HSC English 2nd Paper: the course kit's player (components/course-kit), as HSC ICT has it.
 */
export default async function EnglishLayout({ children, params }: LayoutProps<"/[lang]/english-2nd">) {
  const { lang } = await params;
  const course = await kitContent("eng2");
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <KitProvider id="eng2">
    <CourseMeProvider outline={outlineOf(course)}>
      <CoursePrefsProvider>
      <VisitMark topics={["sub:english", "lvl:hsc"]} />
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

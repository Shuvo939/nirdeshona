import { CourseDeskBar, CourseHeader, CourseSideBar } from "@/components/course-kit/course-shell";
import { VisitMark } from "@/components/feed/visit-mark";
import { KitProvider } from "@/components/course-kit/kit-context";
import { CourseMeProvider } from "@/components/course-kit/me";
import { CoursePrefsProvider } from "@/components/course-kit/prefs";
import { SideShell } from "@/components/ui/side-shell";
import { outlineOf } from "@/lib/course-kit/content";
import { ICT } from "@/lib/ict/kit";
import { isLocale } from "@/lib/i18n/config";

/**
 * HSC ICT is a course player: its own header (back to the course, progress, sections, contents,
 * tutor, account) and footer instead of the site's. The learner's progress loads in the browser.
 */
export default async function IctLayout({ children, params }: LayoutProps<"/[lang]/ict">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <KitProvider id="ict">
    <CourseMeProvider outline={outlineOf(ICT)}>
      <CoursePrefsProvider>
      <VisitMark topics={["sub:ict", "lvl:hsc"]} />
      <CourseHeader course={ICT} locale={locale} />
      <SideShell sidebar={<CourseSideBar course={ICT} locale={locale} />} label={ICT.labels(locale).shell.contentsTitle} footer={<CourseDeskBar course={ICT} locale={locale} />}>
        <main id="main" className="course-ui nd-phone-edge flex flex-1 flex-col pb-20 sm:pb-0 [&>*]:w-full">
          {children}
        </main>
      </SideShell>
      </CoursePrefsProvider>
    </CourseMeProvider>
    </KitProvider>
  );
}

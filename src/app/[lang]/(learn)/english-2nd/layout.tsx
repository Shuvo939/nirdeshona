import { CourseDeskBar, CourseHeader, CourseSideBar } from "@/components/course-kit/course-shell";
import { VisitMark } from "@/components/feed/visit-mark";
import { KitProvider } from "@/components/course-kit/kit-context";
import { CourseMeProvider } from "@/components/course-kit/me";
import { CoursePrefsProvider } from "@/components/course-kit/prefs";
import { SideShell } from "@/components/ui/side-shell";
import { outlineOf } from "@/lib/course-kit/content";
import { ENG2 } from "@/lib/eng2/kit";
import { isLocale } from "@/lib/i18n/config";

/**
 * HSC English 2nd Paper: the course kit's player (components/course-kit), as HSC ICT has it.
 */
export default async function EnglishLayout({ children, params }: LayoutProps<"/[lang]/english-2nd">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <KitProvider id="eng2">
    <CourseMeProvider outline={outlineOf(ENG2)}>
      <CoursePrefsProvider>
      <VisitMark topics={["sub:english", "lvl:hsc"]} />
      <CourseHeader course={ENG2} locale={locale} />
      <SideShell sidebar={<CourseSideBar course={ENG2} locale={locale} />} label={ENG2.labels(locale).shell.contentsTitle} footer={<CourseDeskBar course={ENG2} locale={locale} />}>
        <main id="main" className="course-ui nd-phone-edge flex flex-1 flex-col pb-20 sm:pb-0 [&>*]:w-full">
          {children}
        </main>
      </SideShell>
      </CoursePrefsProvider>
    </CourseMeProvider>
    </KitProvider>
  );
}

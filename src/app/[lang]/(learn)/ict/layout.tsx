import { IctCourseHeader, IctSide, ictOutline } from "@/components/ict/course-shell";
import { VisitMark } from "@/components/feed/visit-mark";
import { IctMeProvider } from "@/components/ict/me";
import { IctPrefsProvider } from "@/components/ict/prefs";
import { SideShell } from "@/components/ui/side-shell";
import { getDict } from "@/lib/i18n/dict";
import { isLocale } from "@/lib/i18n/config";

/**
 * HSC ICT is a course player: its own header (back to the course, progress, sections, contents,
 * tutor, account) and footer instead of the site's. The learner's progress loads in the browser.
 */
export default async function IctLayout({ children, params }: LayoutProps<"/[lang]/ict">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <IctMeProvider outline={ictOutline()}>
      <IctPrefsProvider>
      <VisitMark topics={["sub:ict", "lvl:hsc"]} />
      <IctCourseHeader locale={locale} />
      <SideShell sidebar={<IctSide locale={locale} />} label={getDict(locale).ict.shell.contentsTitle}>
        <main id="main" className="course-ui nd-phone-edge flex flex-1 flex-col pb-20 sm:pb-0 [&>*]:w-full">
          {children}
        </main>
      </SideShell>
      </IctPrefsProvider>
    </IctMeProvider>
  );
}

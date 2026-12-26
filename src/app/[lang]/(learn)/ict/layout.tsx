import { IctCourseHeader, ictOutline } from "@/components/ict/course-shell";
import { IctMeProvider } from "@/components/ict/me";
import { IctPrefsProvider } from "@/components/ict/prefs";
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
      <IctCourseHeader locale={locale} />
      <main id="main" className="course-ui nd-phone-edge flex-1 pb-20 sm:pb-0">
        {children}
      </main>
      </IctPrefsProvider>
    </IctMeProvider>
  );
}

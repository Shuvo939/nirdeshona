import { IctMeProvider } from "@/components/ict/me";
import { TutorPanel } from "@/components/ict/tutor-panel";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

/** HSC ICT: the student's progress (client side) and the AI tutor panel for every course page. */
export default async function IctLayout({ children, params }: LayoutProps<"/[lang]/ict">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return (
    <IctMeProvider>
      {children}
      <TutorPanel locale={locale} L={getDict(locale).ict} />
    </IctMeProvider>
  );
}

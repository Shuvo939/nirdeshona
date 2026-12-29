import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppList, AppRow, RowIcon } from "@/components/course-kit/app-list";
import { CourseColumns } from "@/components/course-kit/course-right";
import { FlaskConical } from "@/components/icons";
import { PageHero } from "@/components/ui/page-hero";
import { kitMeta } from "@/lib/course-kit/meta";
import { ENG2 } from "@/lib/eng2/kit";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/lab">): Promise<Metadata> {
  const { lang } = await params;
  const L = ENG2.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(ENG2, lang, "/lab", `${L.labs} — HSC English 2nd Paper`, L.labsText);
}

/** Every grammar lab that is ready. */
export default async function EnglishLabs({ params }: PageProps<"/[lang]/english-2nd/lab">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = ENG2.labels(lang);
  const base = href(lang, ENG2.kit.path);
  return (
    <CourseColumns course={ENG2} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={L.labs} text={L.labsText} crumbs={[{ label: L.title, href: base }, { label: L.labs }]} />
        <AppList>
          {ENG2.homeLabs.map((id) => (
            <AppRow key={id} href={`${base}/lab/${id}`} lead={<RowIcon><FlaskConical /></RowIcon>} title={L.labNames[id]} sub={L.labText[id]} wrap />
          ))}
        </AppList>
      </div>
    </CourseColumns>
  );
}

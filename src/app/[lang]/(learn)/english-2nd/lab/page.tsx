import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppList, AppRow, RowIcon } from "@/components/course-kit/app-list";
import { CourseColumns } from "@/components/course-kit/course-right";
import { FlaskConical } from "@/components/icons";
import { PageHero } from "@/components/ui/page-hero";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/lab">): Promise<Metadata> {
  const { lang } = await params;
  const course = await kitContent("eng2");
  const L = course.labels(isLocale(lang) ? lang : "bn");
  return kitMeta(course, lang, "/lab", `${L.labs} — HSC English 2nd Paper`, L.labsText);
}

/** Every grammar lab that is ready. */
export default async function EnglishLabs({ params }: PageProps<"/[lang]/english-2nd/lab">) {
  const { lang } = await params;
  const course = await kitContent("eng2");
  if (!isLocale(lang)) notFound();
  const L = course.labels(lang);
  const base = href(lang, course.kit.path);
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={L.labs} text={L.labsText} crumbs={[{ label: L.title, href: base }, { label: L.labs }]} />
        <AppList>
          {course.homeLabs.map((id) => (
            <AppRow key={id} href={`${base}/lab/${id}`} lead={<RowIcon><FlaskConical /></RowIcon>} title={L.labNames[id]} sub={L.labText[id]} wrap />
          ))}
        </AppList>
      </div>
    </CourseColumns>
  );
}

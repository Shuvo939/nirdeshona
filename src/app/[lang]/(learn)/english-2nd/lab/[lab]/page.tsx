import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { ToolGate } from "@/components/course-kit/tool-gate";
import { Lab } from "@/components/ict/lab";
import { PageHero } from "@/components/ui/page-hero";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

// Made when it is first opened, then kept. Every page of a course is (docs/COURSE_FILES.md).
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/lab/[lab]">): Promise<Metadata> {
  const { lang, lab } = await params;
  const course = await kitContent("eng2");
  const id = course.homeLabs.find((x) => x === lab);
  const L = course.labels(isLocale(lang) ? lang : "bn");
  return id ? kitMeta(course, lang, `/lab/${id}`, `${L.labNames[id]} — HSC English 2nd Paper`, L.labText[id] ?? "") : {};
}

/** One lab, full width, with the lessons that use it. */
export default async function EnglishLab({ params }: PageProps<"/[lang]/english-2nd/lab/[lab]">) {
  const { lang, lab } = await params;
  const course = await kitContent("eng2");
  const id = course.homeLabs.find((x) => x === lab);
  if (!isLocale(lang) || !id) notFound();
  const L = course.labels(lang);
  const base = href(lang, course.kit.path);
  const uses = course.units.flatMap((u) => u.lessons.filter((l) => l.labs.includes(id)).map((l) => ({ u, l })));
  return (
    <>
      <PageHero compact title={L.labNames[id]} text={L.labText[id]} crumbs={[{ label: L.title, href: base }, { label: L.labs, href: `${base}/lab` }, { label: L.labNames[id] }]} />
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
    </>
  );
}

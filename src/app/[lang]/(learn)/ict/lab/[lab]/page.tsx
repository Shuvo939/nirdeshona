import { ToolGate } from "@/components/course-kit/tool-gate";
import type { Metadata } from "next";
import { ArrowRight } from "@/components/icons";
import { notFound } from "next/navigation";

import { Lab } from "@/components/ict/lab";
import { TutorButton } from "@/components/course-kit/tutor-button";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { isLab, LAB_LIST } from "@/lib/ict/labs";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

// Made when it is first opened, then kept until its text or who may open it changes (docs/COURSE_FILES.md). An address that is not in the index is a 404.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/lab/[lab]">): Promise<Metadata> {
  const { lang, lab } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  if (!isLab(lab)) return {};
  return kitMeta(await kitContent("ict"), lang, `/lab/${lab}`, `${L.labNames[lab]} — HSC ICT ল্যাব`, L.labText[lab]);
}

/** One lab, full width, with the lessons that use it. */
export default async function LabPage({ params }: PageProps<"/[lang]/ict/lab/[lab]">) {
  const { lang, lab } = await params;
  if (!isLocale(lang) || !isLab(lab)) notFound();
  const t = getDict(lang);
  const L = t.ict;
  const base = href(lang, "/ict");
  const ch = LAB_LIST.find((l) => l.id === lab)!.chapter;
  const course = await kitContent("ict");
  const chapter = course.units.find((c) => c.n === ch)!;
  const uses = course.units.flatMap((c) => c.lessons.filter((l) => l.labs.includes(lab)).map((l) => ({ c, l })));
  return (
    <div data-course-col>
      <PageHero
        compact
        title={L.labNames[lab]}
        text={L.labText[lab]}
        actions={<TutorButton label={L.tutor} className="h-9 bg-muted px-3 text-foreground" />}
      />
      <div className="mx-auto w-full flex max-w-6xl flex-col gap-6 px-4 pb-12 pt-2">
        <ToolGate course={course} tool="labs" locale={lang}>
          <Lab id={lab} locale={lang} L={L} />
        </ToolGate>
        <section className="rounded-3xl bg-card p-4 shadow-soft">
          <h2 className="mb-2 text-sm font-bold">
            {L.lessons}: {chapter.title}
          </h2>
          <ul className="flex flex-col">
            {(uses.length ? uses : chapter.lessons.slice(0, 3).map((l) => ({ c: chapter, l }))).map(({ c, l }) => (
              <li key={c.slug + l.slug}>
                <Link href={`${base}/${c.slug}/${l.slug}`} className="flex items-center gap-2 rounded-xl px-1 py-1.5 text-sm hover:bg-muted">
                  <span className="min-w-0 flex-1">{l.title}</span>
                  <ArrowRight className="size-3.5 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

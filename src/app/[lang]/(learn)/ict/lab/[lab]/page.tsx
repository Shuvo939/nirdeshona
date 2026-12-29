import { ToolGate } from "@/components/course-kit/tool-gate";
import { ICT } from "@/lib/ict/kit";
import type { Metadata } from "next";
import { ArrowRight } from "@/components/icons";
import { notFound } from "next/navigation";

import { Lab } from "@/components/ict/lab";
import { TutorButton } from "@/components/course-kit/tutor-button";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { CHAPTERS } from "@/lib/ict/content";
import { isLab, LAB_LIST } from "@/lib/ict/labs";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.flatMap((lang) => LAB_LIST.map((l) => ({ lang, lab: l.id })));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/lab/[lab]">): Promise<Metadata> {
  const { lang, lab } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  if (!isLab(lab)) return {};
  return { title: `${L.labNames[lab]} — HSC ICT ল্যাব`, description: L.labText[lab], alternates: { canonical: `/${lang}/ict/lab/${lab}` } };
}

/** One lab, full width, with the lessons that use it. */
export default async function LabPage({ params }: PageProps<"/[lang]/ict/lab/[lab]">) {
  const { lang, lab } = await params;
  if (!isLocale(lang) || !isLab(lab)) notFound();
  const t = getDict(lang);
  const L = t.ict;
  const base = href(lang, "/ict");
  const ch = LAB_LIST.find((l) => l.id === lab)!.chapter;
  const chapter = CHAPTERS.find((c) => c.n === ch)!;
  const uses = CHAPTERS.flatMap((c) => c.lessons.filter((l) => l.blocks.some((b) => b.t === "lab" && b.lab === lab) || l.task?.lab === lab).map((l) => ({ c, l })));
  return (
    <>
      <PageHero
        compact
        title={L.labNames[lab]}
        text={L.labText[lab]}
        crumbs={[{ label: L.title, href: base }, { label: L.labs, href: `${base}/lab` }, { label: L.labNames[lab] }]}
        actions={<TutorButton label={L.tutor} className="h-9 bg-muted px-3 text-foreground" />}
      />
      <div className="mx-auto w-full flex max-w-6xl flex-col gap-6 px-4 pb-12 pt-2">
        <ToolGate course={ICT} tool="labs" locale={lang}>
          <Lab id={lab} locale={lang} L={L} />
        </ToolGate>
        <section className="rounded-3xl bg-card p-4 shadow-soft">
          <h2 className="mb-2 text-sm font-bold">
            {L.chapter} {formatNumber(chapter.n, lang)} · {chapter.title}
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
    </>
  );
}

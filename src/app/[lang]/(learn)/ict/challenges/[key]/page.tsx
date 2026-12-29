import { PartGate } from "@/components/course-kit/tool-gate";
import { ICT } from "@/lib/ict/kit";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { IctMarkdown } from "@/components/course-kit/maths";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { PageHero } from "@/components/ui/page-hero";
import { challengeByKey, CHALLENGES } from "@/lib/ict/challenges";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const dynamicParams = false;
// As lessons: a page made just before staff changed who may open it heals by itself.
export const revalidate = 300;
export const generateStaticParams = () => LOCALES.flatMap((lang) => CHALLENGES.map((c) => ({ lang, key: c.key })));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/challenges/[key]">): Promise<Metadata> {
  const { lang, key } = await params;
  const c = challengeByKey(key);
  return c ? { title: `${c.title} — HSC ICT চ্যালেঞ্জ`, description: c.md, alternates: { canonical: `/${lang}/ict/challenges/${c.key}` } } : {};
}

export default async function ChallengePage({ params }: PageProps<"/[lang]/ict/challenges/[key]">) {
  const { lang, key } = await params;
  const c = challengeByKey(key);
  if (!isLocale(lang) || !c) notFound();
  const L = getDict(lang).ict;
  const base = href(lang, "/ict");
  return (
    <>
      <PageHero compact title={c.title} eyebrow={<span className="text-xs font-bold text-muted-foreground">{L.level[c.level]} · {c.lang.toUpperCase()}</span>} crumbs={[{ label: L.title, href: base }, { label: L.challenges, href: `${base}/challenges` }, { label: c.title }]}>
        <IctMarkdown className="prose-nd mt-2 max-w-none">{c.md}</IctMarkdown>
      </PageHero>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-2">
        <PartGate course={ICT} part={`challenge:${c.key}`} locale={lang} title={ICT_PRO[lang].toolTitle} />
      </div>
    </>
  );
}

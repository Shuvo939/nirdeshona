import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitUnit } from "@/components/course-kit/pages/unit";
import { SetList } from "@/components/eng2/set-list";
import { unitBySlug, writtenUnits } from "@/lib/course-kit/content";
import { kitMeta } from "@/lib/course-kit/meta";
import { ENG2 } from "@/lib/eng2/kit";
import { itemOfModule, setRows } from "@/lib/eng2/sets";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

export const dynamicParams = false;
// As lessons: a page made just before staff changed who may open it heals by itself.
export const revalidate = 300;
export const generateStaticParams = () => LOCALES.flatMap((lang) => writtenUnits(ENG2).map((c) => ({ lang, chapter: c.slug })));

export async function generateMetadata({ params }: PageProps<"/[lang]/english-2nd/[chapter]">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const c = unitBySlug(ENG2, chapter);
  return c ? kitMeta(ENG2, lang, `/${c.slug}`, `${c.title} — HSC English 2nd Paper`, c.blurb) : {};
}

export default async function ModulePage({ params }: PageProps<"/[lang]/english-2nd/[chapter]">) {
  const { lang, chapter } = await params;
  const c = unitBySlug(ENG2, chapter);
  if (!isLocale(lang) || !c?.lessons.length) notFound();
  const item = itemOfModule(c.n);
  return <KitUnit course={ENG2} unit={c} lang={lang} tests={item ? <SetList rows={setRows(item)} base={href(lang, ENG2.kit.path)} locale={lang} each={item.each} /> : undefined} />;
}

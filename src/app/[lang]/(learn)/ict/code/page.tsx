import { ToolGate } from "@/components/course-kit/tool-gate";
import { ICT } from "@/lib/ict/kit";
import type { Metadata } from "next";
import { Code2 } from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { ProjectsHome } from "@/components/ict/projects-home";
import { PageHero } from "@/components/ui/page-hero";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/code">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  return { title: `${L.playground} — HSC ICT`, description: L.playgroundText, alternates: { canonical: `/${lang}/ict/code` } };
}

export default async function CodeHome({ params }: PageProps<"/[lang]/ict/code">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.ict;
  return (
    <>
      <PageHero compact className="max-sm:mt-0" title={L.playground} text={L.playgroundText} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: href(lang, "/ict") }, { label: L.playground }]} aside={<IconArt><Code2 className="size-[38%]" /></IconArt>} />
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-2">
        <ToolGate course={ICT} tool="playground" locale={lang}>
          <ProjectsHome locale={lang} L={L} />
        </ToolGate>
      </div>
    </>
  );
}

import { ToolGate } from "@/components/course-kit/tool-gate";
import { kitContent } from "@/lib/course-kit/all";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProjectsHome } from "@/components/ict/projects-home";
import { PageHero } from "@/components/ui/page-hero";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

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
    <div data-course-col>
      <PageHero compact className="max-sm:mt-0" title={L.playground} text={L.playgroundText} />
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-2">
        <ToolGate course={await kitContent("ict")} tool="playground" locale={lang}>
          <ProjectsHome locale={lang} L={L} />
        </ToolGate>
      </div>
    </div>
  );
}

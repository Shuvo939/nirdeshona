import { ToolGate } from "@/components/course-kit/tool-gate";
import { kitContent } from "@/lib/course-kit/all";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StudioStart } from "@/components/ict/studio/start";
import { PageHero } from "@/components/ui/page-hero";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";
import { STUDIO } from "@/lib/i18n/ict-studio";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/code">): Promise<Metadata> {
  const { lang } = await params;
  const T = STUDIO[isLocale(lang) ? lang : "bn"];
  return kitMeta(await kitContent("ict"), lang, `/code`, `${T.title} | HSC ICT`, T.text);
}

export default async function CodeHome({ params }: PageProps<"/[lang]/ict/code">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const T = STUDIO[lang];
  return (
    <div data-course-col>
      <PageHero compact className="max-sm:mt-0" title={T.title} text={T.text} />
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-2">
        <ToolGate course={await kitContent("ict")} tool="playground" locale={lang}>
          <StudioStart locale={lang} />
        </ToolGate>
      </div>
    </div>
  );
}

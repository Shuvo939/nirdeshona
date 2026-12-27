import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SathiLink } from "@/components/dashboard/sathi-link";
import { DishaFace } from "@/components/help/disha-face";
import { OpenDisha } from "@/components/help/open-disha";
import { Sparkles } from "@/components/icons";
import { StudyHub } from "@/components/study/study-hub";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/tutor">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.tutor;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/tutor`, languages: { bn: "/bn/study/tutor", en: "/en/study/tutor" } } };
}

/** Disha's address for search engines and old links: the study page, who Disha is, and the popup open over it. */
export default async function TutorPage({ params }: PageProps<"/[lang]/study/tutor">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.study.tutor;
  return (
    <StudyHub
      lang={lang}
      intro={
        <section className="mx-auto max-w-6xl px-4 pb-6" aria-labelledby="disha-intro">
          <OpenDisha />
          <div className="nd-panel flex flex-col items-start gap-4 rounded-3xl bg-card p-5 shadow-soft sm:flex-row sm:items-center sm:p-6">
            <DishaFace className="size-14 shrink-0" />
            <div className="min-w-0 flex-1">
              <h2 id="disha-intro" className="text-lg font-bold">
                {L.title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{L.text}</p>
            </div>
            <SathiLink className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background sm:w-auto" icon={<Sparkles className="size-4" />} label={t.help.agent.open} />
          </div>
        </section>
      }
    />
  );
}

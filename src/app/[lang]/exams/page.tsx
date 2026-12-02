import type { Metadata } from "next";
import { ClipboardCheck } from "lucide-react";
import { notFound } from "next/navigation";

import { ExamCard } from "@/components/exam/exam-card";
import { IconArt } from "@/components/illustrations/art";
import { PageHero } from "@/components/ui/page-hero";
import { listOpenExams } from "@/lib/content/queries";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/exams">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.exams.title, description: t.exams.subtitle };
}

export default async function ExamsPage({ params }: PageProps<"/[lang]/exams">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const items = await listOpenExams(lang);

  return (
    <>
      <PageHero
        title={t.exams.title}
        text={t.exams.subtitle}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.exams.title }]}
        aside={
          <IconArt>
            <ClipboardCheck className="size-[38%]" />
          </IconArt>
        }
      />
      <div className="mx-auto max-w-6xl px-4 py-10">
        {items.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.exams.empty}</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ExamCard key={item.exam.id} item={item} locale={lang} headingLevel="h2" />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

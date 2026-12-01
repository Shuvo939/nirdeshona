import type { Metadata } from "next";
import { Clock, Radio } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/ui/page-hero";
import { listOpenExams } from "@/lib/content/queries";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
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
      <PageHero title={t.exams.title} text={t.exams.subtitle} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.exams.title }]} />
      <div className="mx-auto max-w-6xl px-4 py-10">
        {items.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.exams.empty}</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(({ exam, questionCount, levelBn, levelEn, subjectBn, subjectEn }) => (
              <Link key={exam.id} href={href(lang, `/exams/${exam.slug}`)} className="group flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm hover:border-primary">
                <div className="flex items-center gap-2">
                  {exam.mode === "live" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-danger">
                      <Radio className="size-3" /> {t.exams.live}
                    </span>
                  ) : (
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary">{t.exams.practice}</span>
                  )}
                  {(levelBn || subjectBn) && (
                    <span className="text-xs text-muted-foreground">{[lang === "bn" ? levelBn : levelEn, lang === "bn" ? subjectBn : subjectEn].filter(Boolean).join(" · ")}</span>
                  )}
                </div>
                <h2 className="text-lg font-semibold leading-snug group-hover:text-primary">{exam.title}</h2>
                {exam.description && <p className="line-clamp-2 text-sm text-muted-foreground">{exam.description}</p>}
                <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-4" /> {formatNumber(exam.durationMinutes, lang)} {t.exams.minutes}
                  </span>
                  <span>
                    {formatNumber(questionCount, lang)} {t.exams.questions}
                  </span>
                  {exam.mode === "live" && exam.startsAt && (
                    <span>
                      {t.exams.startsAt}: {formatDate(exam.startsAt, lang, true)}
                    </span>
                  )}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

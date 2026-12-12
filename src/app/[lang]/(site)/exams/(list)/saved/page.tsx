import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { notFound } from "next/navigation";

import { SavedQuestions } from "@/components/exam/saved-questions";
import { EmptyArt, IconArt } from "@/components/illustrations/art";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { savedQuestions } from "@/lib/exam/stats";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function SavedQuestionsPage({ params }: PageProps<"/[lang]/exams/saved">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/exams/saved`);
  const t = getDict(lang);
  const items = await savedQuestions(user.id).catch(() => []);
  const bn = lang === "bn";

  return (
    <>
      <PageHero
        title={t.exams.savedQuestions}
        text={t.exams.savedQuestionsText}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.exams.title, href: href(lang, "/exams") }, { label: t.exams.savedQuestions }]}
        aside={
          <IconArt>
            <Bookmark className="size-[38%]" />
          </IconArt>
        }
      />
      <div className="mx-auto max-w-3xl px-4 pb-6">
        {items.length === 0 ? (
          <EmptyArt title={t.exams.savedQuestions} text={t.exams.noSavedQuestions} />
        ) : (
          <SavedQuestions
            locale={lang}
            t={t.exams}
            q={t.quiz}
            items={items.map((x) => ({
              id: x.id,
              type: x.type,
              stem: x.stem,
              explanation: x.explanation,
              savedAt: x.created_at,
              options: x.options,
              answer: x.numeric != null ? String(x.numeric) : x.accepted?.[0] || x.model || null,
              note: x.note,
              difficulty: x.difficulty,
              subjectId: x.subject_id,
              subject: bn ? x.subject_bn : (x.subject_en ?? x.subject_bn),
              level: bn ? x.level_bn : (x.level_en ?? x.level_bn),
              chapter: bn ? x.chapter_bn : (x.chapter_en ?? x.chapter_bn),
              wrong: !!x.wrong,
            }))}
          />
        )}
      </div>
    </>
  );
}

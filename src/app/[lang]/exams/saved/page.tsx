import type { Metadata } from "next";
import { Bookmark, CheckCircle2 } from "lucide-react";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { EmptyArt, IconArt } from "@/components/illustrations/art";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { savedQuestions } from "@/lib/exam/stats";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const BN = ["ক", "খ", "গ", "ঘ", "ঙ", "চ"];
const EN = ["A", "B", "C", "D", "E", "F"];

export default async function SavedQuestions({ params }: PageProps<"/[lang]/exams/saved">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/exams/saved`);
  const t = getDict(lang);
  const items = await savedQuestions(user.id).catch(() => []);
  const letters = lang === "bn" ? BN : EN;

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
      <div className="mx-auto max-w-3xl px-4">
        {items.length === 0 ? (
          <EmptyArt title={t.exams.savedQuestions} text={t.exams.noSavedQuestions} />
        ) : (
          <ol className="flex flex-col gap-4">
            {items.map((q, i) => (
              <li key={q.id} className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
                <p className="mb-2 text-sm font-semibold text-primary">{formatNumber(i + 1, lang)}.</p>
                <Markdown className="prose-nd">{q.stem}</Markdown>
                {q.options && q.options.length > 0 && (
                  <ul className="mt-4 flex flex-col gap-2">
                    {q.options.map((o, j) => (
                      <li key={j} className={cn("flex items-center gap-3 rounded-2xl border-2 px-3 py-2 text-sm", o.correct ? "border-success bg-success-soft" : "border-border")}>
                        <span className={cn("grid size-7 place-items-center rounded-lg text-xs font-bold", o.correct ? "bg-success text-white" : "bg-muted text-muted-foreground")}>{letters[j]}</span>
                        <span className="flex-1">{q.type === "true_false" ? (o.text === "true" ? t.exams.true : o.text === "false" ? t.exams.false : o.text) : o.text}</span>
                        {o.correct && <CheckCircle2 className="size-4 text-success" />}
                      </li>
                    ))}
                  </ul>
                )}
                {(!q.options || q.options.length === 0) && (q.accepted?.[0] || q.numeric != null || q.model) && (
                  <p className="mt-4 rounded-2xl bg-success-soft p-4 text-sm">
                    <span className="font-semibold">{t.exams.correctAnswer}: </span>
                    {q.numeric != null ? String(q.numeric) : q.accepted?.[0] || q.model}
                  </p>
                )}
                {q.explanation && (
                  <p className="mt-3 rounded-2xl bg-secondary p-4 text-sm">
                    <span className="font-semibold text-primary">{t.exams.explanation}: </span>
                    {q.explanation}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}

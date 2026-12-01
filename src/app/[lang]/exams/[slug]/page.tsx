import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StartExamButton } from "@/components/exam/start-button";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { getExamBySlug } from "@/lib/content/queries";
import { isExamOpen } from "@/lib/exam/service";
import { findOpenAttempt } from "@/lib/exam/view";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/exams/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const exam = await getExamBySlug(decodeURIComponent(slug));
  return exam ? { title: exam.title, description: exam.description ?? undefined } : {};
}

export default async function ExamPage({ params }: PageProps<"/[lang]/exams/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const exam = await getExamBySlug(decodeURIComponent(slug));
  if (!exam || exam.status === "draft" || exam.status === "archived") notFound();
  const t = getDict(lang);
  const user = await getSessionUser();
  const open = isExamOpen(exam);
  const resume = user ? await findOpenAttempt(exam.id, user.id) : null;
  const self = href(lang, `/exams/${exam.slug}`);

  return (
    <>
      <PageHero title={exam.title} text={exam.description} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.exams.title, href: href(lang, "/exams") }]} />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">{exam.mode === "live" ? t.exams.live : t.exams.practice}</dt>
              <dd className="text-lg font-semibold">
                {formatNumber(exam.durationMinutes, lang)} {t.exams.minutes}
              </dd>
            </div>
            {exam.mode === "live" && exam.startsAt && exam.endsAt && (
              <div>
                <dt className="text-muted-foreground">
                  {t.exams.startsAt} – {t.exams.endsAt}
                </dt>
                <dd className="font-semibold">
                  {formatDate(exam.startsAt, lang, true)} – {formatDate(exam.endsAt, lang, true)}
                </dd>
              </div>
            )}
          </dl>
          <div className="mt-6">
            {!user ? (
              <Link href={href(lang, `/login?next=${encodeURIComponent(self)}`)} className="inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
                {t.exams.loginToStart}
              </Link>
            ) : resume ? (
              <Link href={href(lang, `/exams/attempt/${resume.id}`)} className="inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
                {t.exams.continue}
              </Link>
            ) : open ? (
              <StartExamButton examId={exam.id} locale={lang} label={t.exams.start} errorLabel={t.auth.error} />
            ) : (
              <p className="rounded-2xl bg-muted p-4 text-muted-foreground">{t.exams.notOpen}</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

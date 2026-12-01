import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { listMyAttempts } from "@/lib/exam/view";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function Dashboard({ params }: PageProps<"/[lang]/dashboard">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard`);
  const t = getDict(lang);
  const attempts = await listMyAttempts(user.id);

  return (
    <>
      <PageHero title={t.dashboard.title} text={user.name} />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h2 className="mb-4 text-xl font-bold text-brand-deep">{t.dashboard.attempts}</h2>
        {attempts.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
            {t.dashboard.none}{" "}
            <Link href={href(lang, "/exams")} className="font-semibold text-primary">
              {t.home.startExam}
            </Link>
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {attempts.map(({ attempt, title }) => (
              <li key={attempt.id}>
                <Link href={href(lang, `/exams/attempt/${attempt.id}`)} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm hover:border-primary">
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="text-sm text-muted-foreground">{formatDate(attempt.startedAt, lang, true)}</span>
                  </span>
                  <span className="shrink-0 font-bold tabular-nums text-primary">
                    {attempt.status === "in_progress" ? t.exams.continue : `${formatNumber(attempt.totalScore, lang)}/${formatNumber(attempt.maxScore, lang)}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

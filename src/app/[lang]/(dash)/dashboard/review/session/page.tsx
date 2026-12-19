import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ReviewSession } from "@/components/study/review-session";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { dueQuestions, syncCards } from "@/lib/study";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const UUID = /^[0-9a-f-]{36}$/i;

/** One revision set: ?n= 5, 10 or 20 due questions (default 10), ?subject= one subject only. Nothing due: back to the revision page. */
export default async function ReviewSessionPage({ params, searchParams }: PageProps<"/[lang]/dashboard/review/session">) {
  const { lang } = await params;
  const sp = await searchParams;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/review/session`);
  const t = getDict(lang);
  const size = [5, 10, 20].includes(Number(sp.n)) ? Number(sp.n) : 10;
  const subject = typeof sp.subject === "string" && UUID.test(sp.subject) ? sp.subject : undefined;
  await syncCards(user.id).catch(() => {});
  const questions = await dueQuestions(user.id, size, subject);
  if (!questions.length) redirect(`/${lang}/dashboard/review`);
  return (
    <>
      <PageHero
        title={t.study.dash.sessionTitle}
        crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.study.title, href: href(lang, "/dashboard/review") }, { label: t.study.start }]}
        compact
      />
      <div className="mx-auto max-w-3xl px-4 pb-6">
        <ReviewSession questions={questions} locale={lang} t={t.exams} q={t.quiz} s={t.study} />
      </div>
    </>
  );
}

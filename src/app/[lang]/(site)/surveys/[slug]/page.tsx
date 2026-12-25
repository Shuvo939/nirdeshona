import type { Metadata } from "next";
import { ArrowLeft, CalendarClock, LogIn } from "@/components/icons";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { surveyLabels } from "@/components/surveys/labels";
import { SurveyForm } from "@/components/surveys/survey-form";
import { SurveyResults } from "@/components/surveys/survey-results";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { dhakaToday } from "@/lib/circulars/rules";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getSurvey, hasAnswered, surveyResults } from "@/lib/surveys";
import { acceptsResponses } from "@/lib/surveys/rules";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/surveys/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const s = await getSurvey(slug, false).catch(() => null);
  if (!s) return {};
  const title = lang === "en" && s.titleEn ? s.titleEn : s.titleBn;
  const intro = (lang === "en" && s.introEn ? s.introEn : s.introBn).replace(/[#*_>`[\]()]/g, "").slice(0, 160);
  return { title, description: intro || undefined, alternates: { canonical: `/${lang}/surveys/${slug}` } };
}

/** One survey: the questions while it is open; the totals for people who answered or once it has ended. */
export default async function SurveyPage({ params }: PageProps<"/[lang]/surveys/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const user = await getSessionUser();
  const s = await getSurvey(slug, !!user && roleAtLeast(user.role, "editor")).catch(() => null);
  if (!s) notFound();
  const t = getDict(lang);
  const T = t.surveys;
  const en = lang === "en";
  const title = en && s.titleEn ? s.titleEn : s.titleBn;
  const intro = en && s.introEn ? s.introEn : s.introBn;
  const open = acceptsResponses(s, dhakaToday());
  const answered = !!user && (await hasAnswered(s.id, user.id));
  const showTotals = s.showResults && (answered || !open);
  const totals = showTotals ? await surveyResults(s) : null;
  const card = "rounded-3xl bg-card p-5 shadow-soft sm:p-8";
  return (
    <>
      <PageHero title={title} lang={en && s.titleEn ? "en" : "bn"} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: T.title, href: href(lang, "/surveys") }, { label: title }]} narrow />
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4">
        {(intro || s.closesOn) && (
          <article className={card}>
            {s.closesOn && (
              <p className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarClock className="size-4" /> {T.until}: {formatDate(s.closesOn, lang)}
              </p>
            )}
            {intro && <Markdown className="prose-nd max-w-none">{intro}</Markdown>}
          </article>
        )}
        {!open ? (
          <p className="rounded-3xl bg-warning-soft p-5 font-semibold text-warning">{T.closed}</p>
        ) : answered ? (
          <p className="rounded-3xl bg-success-soft p-5 font-semibold text-success">{T.already}</p>
        ) : s.audience === "members" && !user ? (
          <div className={`${card} flex flex-col items-start gap-4`}>
            <p className="font-medium">{T.signIn}</p>
            <Link href={`${href(lang, "/login")}?next=${encodeURIComponent(`/${lang}/surveys/${slug}`)}`} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
              <LogIn className="size-4" /> {T.signInBtn}
            </Link>
          </div>
        ) : (
          <section className={card}>
            <SurveyForm surveyId={s.id} questions={s.questions} guest={!user} lang={lang} labels={surveyLabels(t)} />
            <p className="mt-6 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">{T.privacy}</p>
          </section>
        )}
        {totals && (
          <section className={card}>
            <h2 className="mb-4 font-display text-2xl text-brand-deep">{T.resultsTitle}</h2>
            <SurveyResults questions={s.questions} results={totals.results} total={totals.total} lang={lang} labels={T} />
          </section>
        )}
        <Link href={href(lang, "/surveys")} className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary">
          <ArrowLeft className="size-4" /> {T.all}
        </Link>
      </div>
    </>
  );
}

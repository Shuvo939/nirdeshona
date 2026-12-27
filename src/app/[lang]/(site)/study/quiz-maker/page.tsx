import type { Metadata } from "next";
import { LogIn, ListChecks } from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { QuizMaker } from "@/components/study/quiz-maker";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { creditsFor } from "@/lib/credits";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/quiz-maker">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.quizMaker;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/quiz-maker`, languages: { bn: "/bn/study/quiz-maker", en: "/en/study/quiz-maker" } } };
}

export default async function QuizMakerPage({ params }: PageProps<"/[lang]/study/quiz-maker">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.study.quizMaker;
  const user = await getSessionUser();
  const credits = user && (await creditsFor(user.id));

  return (
    <>
      <PageHero
        title={L.title}
        text={L.text}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.study.title, href: href(lang, "/study") }, { label: L.title }]}
        aside={
          <IconArt>
            <ListChecks className="size-[38%]" />
          </IconArt>
        }
      />
      <div className="mx-auto max-w-3xl px-4 pb-10">
        {user && credits ? (
          <QuizMaker L={L} lang={lang} credits={{ left: credits.left, renewsAt: credits.renewsAt, costs: { 5: credits.prices.quiz5, 10: credits.prices.quiz10 } }} />
        ) : (
          <section className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-lg font-semibold">{L.login}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{L.loginText}</p>
            </div>
            <Link
              href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/study/quiz-maker`)}`}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background"
            >
              <LogIn className="size-4" /> {t.nav.login}
            </Link>
          </section>
        )}
      </div>
    </>
  );
}

import { ArrowRight, ClipboardCheck } from "lucide-react";
import Link from "next/link";

import { ArticleCard } from "@/components/content/article-card";
import { Icon } from "@/components/ui/icon";
import { pillars, services } from "@/config/site";
import { listArticles } from "@/lib/content/queries";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "bn";
  const t = getDict(locale);
  const latest = await listArticles({ locale, limit: 6 });

  return (
    <>
      <section className="hero-pattern text-white">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:pb-24 sm:pt-20">
          <p className="mb-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-sm text-white/85 ring-1 ring-white/20">{t.tagline}</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">{t.home.heroTitle}</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/80">{t.home.heroText}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={href(locale, "/exams")} className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-brand-deep shadow-lg hover:brightness-105">
              <ClipboardCheck className="size-5" /> {t.home.startExam}
            </Link>
            <Link href="#pillars" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-3 font-semibold ring-1 ring-white/30 hover:bg-white/20">
              {t.home.explore} <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section id="pillars" className="mx-auto -mt-10 max-w-6xl scroll-mt-24 px-4">
        <h2 className="sr-only">{t.home.pillars}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => (
            <div key={p.key} className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-sm">
              <Link href={href(locale, p.href)} className="group flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-primary">
                  <Icon name={p.icon} className="size-6" />
                </span>
                <span className="text-xl font-bold group-hover:text-primary">{locale === "bn" ? p.titleBn : p.titleEn}</span>
              </Link>
              <p className="mt-3 text-sm text-muted-foreground">{locale === "bn" ? p.trailBn : p.trailEn}</p>
              {"extra" in p && (
                <Link href={href(locale, p.extra.href)} className="mt-3 text-sm font-semibold text-primary hover:underline">
                  {locale === "bn" ? p.extra.titleBn : p.extra.titleEn} →
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {latest.length > 0 && (
        <section className="mx-auto mt-14 max-w-6xl px-4">
          <h2 className="mb-5 text-2xl font-bold text-brand-deep">{t.home.latest}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((a) => (
              <ArticleCard key={a.id} a={a} locale={locale} />
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto mt-14 max-w-6xl px-4">
        <h2 className="mb-5 text-2xl font-bold text-brand-deep">{t.home.services}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {services.map((s) => (
            <a key={s.key} href={s.href} className="flex items-center justify-between rounded-3xl border border-border bg-card p-5 shadow-sm hover:border-primary">
              <span className="font-semibold">{locale === "bn" ? s.titleBn : s.titleEn}</span>
              {s.live ? <ArrowRight className="size-4 text-primary" /> : <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs text-warning">{t.home.soon}</span>}
            </a>
          ))}
        </div>
      </section>
    </>
  );
}

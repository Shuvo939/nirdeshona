import type { Metadata } from "next";
import { BadgeCheck, CheckCircle2, Lightbulb, Lock, Scale, Target, UserRound } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { Eyebrow, PageHero } from "@/components/ui/page-hero";
import { about } from "@/content/pages";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { TINTS } from "@/lib/content/tint";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  const d = about[isLocale(lang) ? lang : "bn"];
  return { title: d.title, description: d.intro, alternates: { canonical: `/${lang}/about` } };
}

const valueIcons = [BadgeCheck, Lightbulb, Scale, Lock];

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const d = about[lang];

  return (
    <>
      <PageHero title={d.title} text={d.intro} eyebrow={<Eyebrow>{t.brand}</Eyebrow>} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: d.title }]} />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
        <section className="grid gap-6 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8 lg:grid-cols-[auto_1fr]">
          <span className="grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-soft">
            <Target className="size-7" />
          </span>
          <div>
            <h2 className="font-display text-2xl text-brand-deep">{d.mission}</h2>
            <p className="mt-3 max-w-3xl text-lg leading-relaxed text-foreground/85">{d.missionText}</p>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {d.values.map((v, i) => {
            const I = valueIcons[i] ?? BadgeCheck;
            return (
              <div key={v.t} className="rounded-3xl border border-border bg-card p-5 shadow-soft">
                <span className={`grid size-11 place-items-center rounded-2xl ${TINTS[i % TINTS.length]}`}>
                  <I className="size-5" />
                </span>
                <h3 className="mt-4 text-lg">{v.t}</h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted-foreground">{v.d}</p>
              </div>
            );
          })}
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
            <h2 className="font-display text-2xl text-brand-deep">{d.what}</h2>
            <ul className="mt-4 flex flex-col gap-3">
              {d.whatItems.map((w) => (
                <li key={w} className="flex gap-3">
                  <CheckCircle2 className="mt-1 size-5 shrink-0 text-primary" /> {w}
                </li>
              ))}
            </ul>
          </div>
          <div className="hero-pattern flex flex-col justify-between rounded-3xl p-6 text-white sm:p-8">
            <div>
              <span className="grid size-12 place-items-center rounded-2xl bg-white/15">
                <UserRound className="size-6" />
              </span>
              <h2 className="mt-4 font-display text-2xl">{d.founder}</h2>
              <p className="mt-2 leading-relaxed text-white/85">{d.founderText}</p>
            </div>
            <Link href={href(lang, "/contact")} className="mt-6 w-fit rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent">
              {t.contact.title}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

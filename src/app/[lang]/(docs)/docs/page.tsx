import type { Metadata } from "next";
import {
  ArrowRight,
  BookOpenText,
  Clock,
  Layers,
  Lock,
  MessageCircle,
  Sparkles,
} from "@/components/icons";
import { notFound } from "next/navigation";

import { SathiLink } from "@/components/dashboard/sathi-link";
import { TeamOnly } from "@/components/docs/docs-nav";
import { DocsSearch } from "@/components/docs/docs-search";
import { popularDocs } from "@/components/docs/docs-shell";
import { SECTION_ICON } from "@/components/docs/icons";
import Link from "@/components/ui/link";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { DOC_SECTIONS, docHref, pagesOf, sectionHref } from "@/lib/docs";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { AreaCard, AskDisha } from "@/components/layout/areas";
import { SideFooter } from "@/components/layout/side-footer";
import { SideRight } from "@/components/ui/side-shell";
import { areaText } from "@/lib/i18n/areas";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/docs">): Promise<Metadata> {
  const { lang } = await params;
  const D = getDict(isLocale(lang) ? lang : "bn").docs;
  return {
    title: D.title,
    description: D.text,
    alternates: {
      canonical: `/${lang}/docs`,
      languages: { bn: "/bn/docs", en: "/en/docs" },
    },
  };
}

/** Docs home: search, who each section is for, where to start, and what changed lately. */
export default async function DocsHome({ params }: PageProps<"/[lang]/docs">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const D = t.docs;
  const pub = DOC_SECTIONS.filter((s) => !s.team);
  const team = DOC_SECTIONS.filter((s) => s.team);
  const pubPages = pub.flatMap((s) => pagesOf(lang, s.id));
  const minutes = pubPages.reduce((n, p) => n + p.minutes, 0);
  const latest = [...pubPages]
    .sort((a, b) => b.updated.localeCompare(a.updated) || a.order - b.order)
    .slice(0, 5);
  const start = pagesOf(lang, "start");

  const card = (s: (typeof DOC_SECTIONS)[number]) => {
    const I = SECTION_ICON[s.icon];
    const pages = pagesOf(lang, s.id);
    return (
      <li
        key={s.id}
        className="flex flex-col rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover"
      >
        <Link
          href={sectionHref(lang, s.id)}
          className="group flex items-start gap-3"
        >
          <span
            className={`grid size-11 shrink-0 place-items-center rounded-2xl ${I.tint}`}
          >
            <I.icon className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-lg font-bold leading-tight">
              {s.title[lang]}{" "}
              {s.team && <Lock className="size-3.5 text-muted-foreground" />}
            </span>
            <span className="mt-0.5 block text-sm text-muted-foreground">
              {s.blurb[lang]}
            </span>
          </span>
          <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
        </Link>
        <ul className="mt-4 flex flex-col border-t border-border pt-3">
          {pages.slice(0, 4).map((p) => (
            <li key={p.slug}>
              <Link
                href={docHref(lang, p)}
                className="flex items-center gap-2 rounded-lg py-1.5 text-sm font-medium text-foreground/85 transition hover:text-foreground"
              >
                <BookOpenText className="size-3.5 shrink-0 text-muted-foreground" />{" "}
                <span className="truncate">{p.title}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-auto pt-3 text-xs text-muted-foreground">
          {D.pages.replace("{n}", formatNumber(pages.length, lang))}
        </p>
      </li>
    );
  };

  const right = (
    <>
      <AskDisha locale={lang} text={areaText(lang).ask.info} />
      <AreaCard title={D.latest}>
        <ul className="flex flex-col">
          {latest.map((p) => (
            <li key={p.section + p.slug}>
              <Link href={docHref(lang, p)} className="-mx-2 block rounded-xl px-2 py-2 text-sm font-medium leading-snug transition hover:bg-muted">
                {p.title}
              </Link>
            </li>
          ))}
        </ul>
      </AreaCard>
      <AreaCard title={D.shortcuts}>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-sm">
          {[["Ctrl K", D.searchShort], ["Alt ← →", `${D.prev} / ${D.next}`]].map(([k, v]) => (
            <div key={k} className="contents">
              <dt>
                <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-xs">{k}</kbd>
              </dt>
              <dd className="text-muted-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      </AreaCard>
    </>
  );

  return (
    <SideRight right={right} label={D.latest} footer={<SideFooter locale={lang} kind="docs" />}>
      <div data-area-col className="min-w-0">
      <PageHero
        title={D.title}
        text={D.text}
        crumbs={[
          { label: t.nav.home, href: href(lang, "/") },
          { label: D.title },
        ]}
        innerClassName="max-w-5xl"
      >
        <DocsSearch
          locale={lang}
          labels={D}
          popular={popularDocs(lang)}
          variant="hero"
        />
        <HeroStats
          items={[
            {
              icon: <Layers className="size-4" />,
              label: `${formatNumber(pub.length, lang)} ${D.stats.sections}`,
            },
            {
              icon: <BookOpenText className="size-4" />,
              label: `${formatNumber(pubPages.length, lang)} ${D.stats.pages}`,
            },
            {
              icon: <Clock className="size-4" />,
              label: `${formatNumber(minutes, lang)} ${D.stats.minutes}`,
            },
          ]}
        />
      </PageHero>

      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-12 pt-2 sm:gap-10">
        {/* Disha first: the quickest answer, opened as a chat popup right here. */}
        <SathiLink className="xl:hidden flex w-full items-center gap-3 rounded-3xl bg-card p-4 text-left shadow-soft transition hover:shadow-hover sm:p-5">
          <span aria-hidden className="relative grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <MessageCircle className="size-5" />
            <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-card bg-success" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold leading-tight">{t.help.agent.askCta}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{t.help.agent.askText}</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </SathiLink>

        {start.length > 0 && (
          <section>
            <h2 className="mb-3 flex items-center gap-2 px-1 text-lg font-bold">
              <Sparkles className="size-5 text-accent" /> {D.start}
            </h2>
            <ol className="flex flex-col gap-2 sm:grid sm:grid-cols-2 sm:gap-3 2xl:grid-cols-4">
              {start.map((p, i) => (
                <li key={p.slug}>
                  <Link
                    href={docHref(lang, p)}
                    className="group flex h-full items-start gap-3 rounded-3xl bg-card p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-hover sm:flex-col sm:gap-0"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {formatNumber(i + 1, lang)}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold leading-snug sm:mt-3">{p.title}</span>
                      <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section>
          <h2 className="mb-3 px-1 text-lg font-bold">{D.browse}</h2>
          <ul className="grid gap-4 md:grid-cols-2">{pub.map(card)}</ul>
        </section>

        <TeamOnly>
          <section>
            <h2 className="mb-1 flex items-center gap-2 px-1 text-lg font-bold">
              <Lock className="size-4" /> {D.teamTitle}
            </h2>
            <p className="mb-3 px-1 text-sm text-muted-foreground">
              {D.teamText}
            </p>
            <ul className="grid gap-4 md:grid-cols-3">{team.map(card)}</ul>
          </section>
        </TeamOnly>

        <div className="xl:hidden">
          <section className="rounded-3xl bg-card p-5 shadow-soft">
            <h2 className="mb-2 font-bold">{D.latest}</h2>
            <ul className="flex flex-col">
              {latest.map((p) => (
                <li
                  key={p.locale + p.section + p.slug}
                  className="border-t border-border first:border-0"
                >
                  <Link
                    href={docHref(lang, p)}
                    className="group flex items-center gap-3 py-2.5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium group-hover:underline">
                        {p.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {
                          DOC_SECTIONS.find((s) => s.id === p.section)?.title[
                            lang
                          ]
                        }
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      </div>
    </SideRight>
  );
}

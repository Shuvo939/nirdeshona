import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  Languages,
  Lock,
} from "@/components/icons";

import { ReadingSize } from "@/components/content/reading-size";
import Link from "@/components/ui/link";
import { Crumbs } from "@/components/ui/page-hero";
import { docHref, sectionHref, sectionOf, type DocMeta, type DocPage } from "@/lib/docs";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { DocArticle } from "./doc-article";
import { DocActions, DocFeedback, PageKeys } from "./doc-tools";
import { SideFooter } from "@/components/layout/side-footer";
import { SideRight } from "@/components/ui/side-shell";
import { DocToc, DocTocInline, ReadProgress } from "./doc-toc";
import { SECTION_ICON } from "./icons";

const dateOf = (iso: string, locale: Locale) =>
  new Date(`${iso}T00:00:00+06:00`).toLocaleDateString(
    locale === "bn" ? "bn-BD" : "en-GB",
    { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" },
  );

/** One documentation page: title, meta, body, outline, feedback and previous / next. */
export function DocView({
  locale,
  page,
  fallback,
  prev,
  next,
}: {
  locale: Locale;
  page: DocPage;
  fallback: boolean;
  prev: DocMeta | null;
  next: DocMeta | null;
}) {
  const t = getDict(locale);
  const D = t.docs;
  const s = sectionOf(page.section)!;
  const I = SECTION_ICON[s.icon];
  const path = docHref(locale, page);
  const prevHref = prev ? docHref(locale, prev) : undefined;
  const nextHref = next ? docHref(locale, next) : undefined;
  return (
    <SideRight
      className="xl:grid-cols-[minmax(0,1fr)_16rem]"
      label={D.onThisPage}
      right={page.headings.length > 0 && <DocToc headings={page.headings} labels={D} />}
      footer={<SideFooter locale={locale} kind="docs" />}
    >
      <div className="mx-auto w-full max-w-3xl py-6 sm:py-8 lg:px-8 xl:max-w-[52rem]">
      <ReadProgress />
      <PageKeys prev={prevHref} next={nextHref} />
      <article className="min-w-0" lang={page.locale}>
        <Crumbs
          items={[
            { label: D.title, href: href(locale, "/docs") },
            { label: s.title[locale], href: sectionHref(locale, s.id) },
            { label: page.title },
          ]}
          className="print:hidden"
        />
        <div className="mt-4 flex items-start gap-3">
          <span
            className={`mt-1 hidden size-11 shrink-0 place-items-center rounded-2xl sm:grid ${I.tint}`}
          >
            <I.icon className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl">
              {page.title}
            </h1>
            <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">
              {page.description}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          {s.team && (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
              <Lock className="size-3" /> {D.teamOnly}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4" />{" "}
            {D.minutes.replace("{n}", formatNumber(page.minutes, locale))}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" /> {D.updated}{" "}
            {dateOf(page.updated, locale)}
          </span>
          <span className="ml-auto flex items-center gap-2">
            <ReadingSize labels={t.ui.readSize} />
            <DocActions labels={D} />
          </span>
        </div>
        {fallback && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-muted px-4 py-3 text-sm">
            <Languages className="mt-0.5 size-4 shrink-0" /> {D.englishOnly}
          </p>
        )}
        <DocTocInline headings={page.headings} labels={D} />
        <div className="mt-6">
          <DocArticle
            body={page.body}
            headings={page.headings}
            locale={locale}
            labels={D}
          />
        </div>
        <DocFeedback
          locale={locale}
          path={path}
          title={page.title}
          labels={D}
        />
        {(prev || next) && (
          <nav
            aria-label={`${D.prev} / ${D.next}`}
            className="mt-6 grid gap-3 sm:grid-cols-2 print:hidden"
          >
            {prev ? (
              <Link
                href={prevHref!}
                className="group rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover"
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <ArrowLeft className="size-3.5 transition group-hover:-translate-x-0.5" />{" "}
                  {D.prev}
                </span>
                <span className="mt-1 block font-semibold">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link
                href={nextHref!}
                className="group rounded-3xl bg-card p-4 text-right shadow-soft transition hover:shadow-hover"
              >
                <span className="flex items-center justify-end gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {D.next}{" "}
                  <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                </span>
                <span className="mt-1 block font-semibold">{next.title}</span>
              </Link>
            )}
          </nav>
        )}
      </article>
      </div>
    </SideRight>
  );
}

/** A section's pages as cards. */
export function SectionView({
  locale,
  id,
  pages,
}: {
  locale: Locale;
  id: string;
  pages: DocMeta[];
}) {
  const D = getDict(locale).docs;
  const s = sectionOf(id)!;
  const I = SECTION_ICON[s.icon];
  return (
    <div className="mx-auto w-full max-w-4xl py-8 lg:px-8">
      <Crumbs
        items={[
          { label: D.title, href: href(locale, "/docs") },
          { label: s.title[locale] },
        ]}
      />
      <div className="mt-5 flex items-center gap-4">
        <span
          className={`grid size-14 shrink-0 place-items-center rounded-2xl ${I.tint}`}
        >
          <I.icon className="size-7" />
        </span>
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {s.title[locale]}
          </h1>
          <p className="mt-1 text-muted-foreground">{s.blurb[locale]}</p>
        </div>
      </div>
      <ol className="mt-8 grid gap-3 sm:grid-cols-2">
        {pages.map((p, i) => (
          <li key={p.slug}>
            <Link
              href={docHref(locale, p)}
              className="group flex h-full flex-col rounded-3xl bg-card p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-hover"
            >
              <span className="text-xs font-bold text-muted-foreground">
                {formatNumber(i + 1, locale).padStart(
                  2,
                  locale === "bn" ? "০" : "0",
                )}
              </span>
              <span className="mt-1 text-lg font-bold leading-snug">
                {p.title}
              </span>
              <span className="mt-1 flex-1 text-sm text-muted-foreground">
                {p.description}
              </span>
              <span className="mt-3 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Clock className="size-3.5" />{" "}
                {D.minutes.replace("{n}", formatNumber(p.minutes, locale))}
                <ArrowRight className="ml-auto size-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

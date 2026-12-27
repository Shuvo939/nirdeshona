import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, CalendarDays, Clock, Lightbulb, LifeBuoy, MessageCircle } from "@/components/icons";
import { notFound } from "next/navigation";

import { ReadingSize } from "@/components/content/reading-size";
import { ViewBeacon } from "@/components/content/view-beacon";
import { SathiLink } from "@/components/dashboard/sathi-link";
import { DocArticle } from "@/components/docs/doc-article";
import { DocToc, DocTocInline, ReadProgress } from "@/components/docs/doc-toc";
import { DocActions, PageKeys } from "@/components/docs/doc-tools";
import { HelpFeedback } from "@/components/help/feedback";
import { SideFooter } from "@/components/layout/side-footer";
import { SideRight } from "@/components/ui/side-shell";
import Link from "@/components/ui/link";
import { Crumbs } from "@/components/ui/page-hero";
import { headingsOf } from "@/lib/docs/headings";
import { plainText } from "@/lib/docs/plain-text";
import { getHelpArticle, publishedHelp } from "@/lib/help";
import { formatDate, formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { TOPIC_ICON } from "../topic-icons";

async function load(lang: string, slug: string) {
  if (!isLocale(lang)) notFound();
  const a = await getHelpArticle(lang, decodeURIComponent(slug)).catch(() => null);
  if (!a) notFound();
  return { locale: lang as Locale, a };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/help/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const { a } = await load(lang, slug);
  return { title: a.title, description: a.summary ?? undefined, alternates: { canonical: `/${lang}/help/${a.slug}` } };
}

/** Site-relative links in help text ("/contact") get the reader's language. */
const localize = (md: string, locale: string) => md.replace(/\]\(\/(?!bn\/|en\/)/g, `](/${locale}/`);

/** One help article, laid out like a docs page: title, meta, outline, body, feedback, previous / next. */
export default async function HelpArticlePage({ params }: PageProps<"/[lang]/help/[slug]">) {
  const { lang, slug } = await params;
  const { locale, a } = await load(lang, slug);
  const t = getDict(locale);
  const H = t.help;
  const S = H.shell;
  const D = t.docs;
  const siblings = (await publishedHelp(locale).catch(() => [])).filter((x) => x.topic === a.topic);
  const at = siblings.findIndex((x) => x.id === a.id);
  const prev = at > 0 ? siblings[at - 1] : null;
  const next = at >= 0 && at < siblings.length - 1 ? siblings[at + 1] : null;
  const art = (s: string) => href(locale, `/help/${s}`);
  const T = TOPIC_ICON[a.topic] ?? TOPIC_ICON.start!;
  const topicName = H.topics[a.topic as keyof typeof H.topics] ?? a.topic;
  const body = localize(a.body, locale);
  const headings = headingsOf(body);
  const minutes = Math.max(1, Math.round(plainText(body).split(/\s+/).length / 180));
  const jsonLd = { "@context": "https://schema.org", "@type": "TechArticle", headline: a.title, description: a.summary, dateModified: a.updatedAt.toISOString(), inLanguage: locale };

  return (
    <SideRight
      className="xl:grid-cols-[minmax(0,1fr)_16rem]"
      label={D.onThisPage}
      right={headings.length > 0 && <DocToc headings={headings} labels={D} />}
      footer={<SideFooter locale={locale} kind="help" />}
    >
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-8 lg:px-8 xl:max-w-[52rem]">
      <ViewBeacon type="help" id={a.id} />
      <ReadProgress />
      <PageKeys prev={prev ? art(prev.slug) : undefined} next={next ? art(next.slug) : undefined} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="min-w-0" lang={locale}>
        <Crumbs items={[{ label: H.title, href: href(locale, "/help") }, { label: topicName, href: `${href(locale, "/help")}#${a.topic}` }, { label: a.title }]} className="print:hidden" />
        <div className="mt-4 flex items-start gap-3">
          <span className={`mt-1 hidden size-11 shrink-0 place-items-center rounded-2xl sm:grid ${T.tint}`}>
            <T.icon className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl">{a.title}</h1>
            {a.summary && <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">{a.summary}</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4" /> {S.read.replace("{n}", formatNumber(minutes, locale))}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" /> {H.updated}: <time dateTime={a.updatedAt.toISOString()}>{formatDate(a.updatedAt, locale)}</time>
          </span>
          <span className="ml-auto flex items-center gap-2">
            <ReadingSize labels={t.ui.readSize} />
            <DocActions labels={D} />
          </span>
        </div>
        <DocTocInline headings={headings} labels={D} />
        <div className="mt-6">
          <DocArticle body={body} headings={headings} locale={locale} labels={D} />
        </div>

        <div className="mt-10 rounded-3xl bg-muted/60 p-5 print:hidden">
          <HelpFeedback id={a.id} labels={H} />
          <div className="mt-4 flex flex-wrap gap-2">
            <SathiLink className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
              <MessageCircle className="size-4" /> {H.agent.askCta}
            </SathiLink>
            <Link href={`${href(locale, "/contact")}?topic=support&page=${encodeURIComponent(`/${locale}/help/${a.slug}`)}`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold transition hover:bg-muted">
              <LifeBuoy className="size-4" /> {H.contact}
            </Link>
            <Link href={`${href(locale, "/contact")}?topic=feature`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold transition hover:bg-muted">
              <Lightbulb className="size-4 text-warning" /> {H.suggest}
            </Link>
          </div>
        </div>

        {(prev || next) && (
          <nav aria-label={`${S.prev} / ${S.next}`} className="mt-6 grid gap-3 sm:grid-cols-2 print:hidden">
            {prev ? (
              <Link href={art(prev.slug)} className="group rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <ArrowLeft className="size-3.5 transition group-hover:-translate-x-0.5" /> {S.prev}
                </span>
                <span className="mt-1 block font-semibold">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={art(next.slug)} className="group rounded-3xl bg-card p-4 text-right shadow-soft transition hover:shadow-hover">
                <span className="flex items-center justify-end gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {S.next} <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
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

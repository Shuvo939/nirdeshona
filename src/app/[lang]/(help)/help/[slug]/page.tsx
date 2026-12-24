import type { Metadata } from "next";
import { ArrowRight, Lightbulb, LifeBuoy } from "lucide-react";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { HelpFeedback } from "@/components/help/feedback";
import Link from "@/components/ui/link";
import { Crumbs } from "@/components/ui/page-hero";
import { getHelpArticle, publishedHelp } from "@/lib/help";
import { formatDate, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { TOPIC_ICON } from "../topic-icons";
import { ViewBeacon } from "@/components/content/view-beacon";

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

export default async function HelpArticlePage({ params }: PageProps<"/[lang]/help/[slug]">) {
  const { lang, slug } = await params;
  const { locale, a } = await load(lang, slug);
  const t = getDict(locale);
  const H = t.help;
  const related = (await publishedHelp(locale).catch(() => [])).filter((x) => x.topic === a.topic && x.id !== a.id).slice(0, 5);
  const T = TOPIC_ICON[a.topic] ?? TOPIC_ICON.start;
  const topicName = H.topics[a.topic as keyof typeof H.topics] ?? a.topic;
  const jsonLd = { "@context": "https://schema.org", "@type": "TechArticle", headline: a.title, description: a.summary, dateModified: a.updatedAt.toISOString(), inLanguage: locale };

  return (
    <div className="feed-canvas--sm mx-auto grid max-w-6xl gap-8 px-4 pb-6 pt-4 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ViewBeacon type="help" id={a.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="min-w-0 sm:rounded-3xl sm:bg-card sm:p-8 sm:shadow-soft">
        <Crumbs items={[{ label: t.nav.home, href: href(locale, "/") }, { label: H.title, href: href(locale, "/help") }, { label: topicName, href: `${href(locale, "/help")}#${a.topic}` }]} className="mb-4" />
        <span className={`mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${T.tint}`}>
          <T.icon className="size-3.5" /> {topicName}
        </span>
        <h1 className="text-[1.7rem] leading-snug text-brand-deep sm:text-[2rem]">{a.title}</h1>
        {a.summary && <p className="mt-2 text-base leading-relaxed text-muted-foreground sm:text-lg">{a.summary}</p>}
        <Markdown className="prose-nd mt-6 max-w-none [&>*+*]:!mt-4">{localize(a.body, locale)}</Markdown>
        <p className="mt-6 text-xs text-muted-foreground">
          {H.updated}: <time dateTime={a.updatedAt.toISOString()}>{formatDate(a.updatedAt, locale)}</time>
        </p>
        <div className="mt-4">
          <HelpFeedback id={a.id} labels={H} />
        </div>
      </article>

      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        {related.length > 0 && (
          <section className="rounded-2xl bg-card p-4 shadow-soft">
            <h2 className="mb-1 text-sm font-semibold">{H.related}</h2>
            <ul className="flex flex-col">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={href(locale, `/help/${r.slug}`)} className="group flex items-center gap-2 rounded-xl p-2 text-sm font-medium leading-snug transition hover:bg-muted">
                    <span className="min-w-0 flex-1">{r.title}</span>
                    <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Link href={`${href(locale, "/help")}#assistant`} className="flex items-start gap-3 rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-hover">
          <LifeBuoy className="mt-0.5 size-5 shrink-0" />
          <span>
            <span className="block font-semibold">{H.stillNeed}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{H.assistant.title}</span>
          </span>
        </Link>
        <Link href={`${href(locale, "/contact")}?topic=support&page=${encodeURIComponent(`/${locale}/help/${a.slug}`)}`} className="flex items-start gap-3 rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-hover">
          <LifeBuoy className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
          <span>
            <span className="block font-semibold">{H.contact}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{H.stillText}</span>
          </span>
        </Link>
        <Link href={`${href(locale, "/contact")}?topic=feature`} className="flex items-start gap-3 rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-hover">
          <Lightbulb className="mt-0.5 size-5 shrink-0 text-warning" />
          <span>
            <span className="block font-semibold">{H.suggest}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{H.suggestText}</span>
          </span>
        </Link>
      </aside>
    </div>
  );
}

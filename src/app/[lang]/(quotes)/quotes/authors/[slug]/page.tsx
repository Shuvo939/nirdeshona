import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";

import { AuthorFace } from "@/components/quotes/author-face";
import { FollowAuthor } from "@/components/quotes/follow-author";
import { QuotesExplorer } from "@/components/quotes/quotes-explorer";
import { QuotesFrame, quoteTopics } from "@/components/quotes/quotes-frame";
import { JsonLd } from "@/components/seo/json-ld";
import { lifeDate, quoteAuthorLd } from "@/lib/seo/json-ld";
import { publicUrl } from "@/lib/storage/url";
import { formatNumber, isLocale, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { lifeText } from "@/lib/quotes/authors";
import { browseQuotes, getAuthor } from "@/lib/quotes/queries";
import { absoluteUrl, href } from "@/lib/utils";

export const revalidate = 86400;
const PAGE = 12;

export function generateStaticParams() {
  return [];
}

const load = cache(async (lang: string, slug: string) => {
  if (!isLocale(lang) || !/^[a-z0-9-]{1,90}$/.test(slug)) notFound();
  const r = await getAuthor(slug);
  if (!r) notFound();
  if ("moved" in r) permanentRedirect(href(lang, `/quotes/authors/${r.moved}`));
  const a = r.author;
  if (!a.quotes) notFound();
  const locale: Locale = lang;
  return { locale, a, name: pick(a, "name", locale) || a.nameBn || a.nameEn, bio: (locale === "en" ? a.bioEn : a.bioBn) ?? null, life: lifeText(a, locale) };
});

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/authors/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const { locale, name, bio, life } = await load(lang, slug);
  const L = getDict(locale).quotes;
  return {
    title: L.authorTitle.replace("{author}", name),
    description: [name, life && `(${life})`, bio].filter(Boolean).join(" "),
    alternates: { canonical: absoluteUrl(locale, `/quotes/authors/${slug}`), languages: { bn: `/bn/quotes/authors/${slug}`, en: `/en/quotes/authors/${slug}` } },
  };
}

/** One author: who they were, a follow button, and everything of theirs that is here. */
export default async function AuthorPage({ params }: PageProps<"/[lang]/quotes/authors/[slug]">) {
  const { lang, slug } = await params;
  const { locale, a, name, bio, life } = await load(lang, slug);
  const L = getDict(locale).quotes;
  const [first, topics] = await Promise.all([browseQuotes({ locale, sort: "popular", author: slug, limit: PAGE + 1 }), quoteTopics(locale)]);
  const other = locale === "en" ? a.nameBn : a.nameEn;
  return (
    <QuotesFrame locale={locale}>
      <JsonLd data={quoteAuthorLd({ name, slug: a.slug, other, bio, photo: publicUrl(a.photoUrl), born: lifeDate(a.bornYear, a.bornDay), died: lifeDate(a.diedYear, a.diedDay) }, locale)} />
      <div className="flex flex-col gap-2 sm:gap-4">
        <header className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7" data-quote-author>
          <div className="flex items-center gap-4 sm:gap-5">
            <AuthorFace name={name} photo={a.photoUrl} className="size-16 text-2xl sm:size-20 sm:text-3xl" />
            <div className="min-w-0">
              <h1 className="text-xl font-bold leading-snug sm:text-2xl">{name}</h1>
              <p className="text-sm text-muted-foreground">
                {other && other !== name && <span lang={locale === "en" ? "bn" : "en"}>{other}</span>}
                {other && other !== name && life && " · "}
                {life}
              </p>
            </div>
          </div>
          {bio && <p className="mt-3 leading-relaxed">{bio}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <FollowAuthor slug={a.slug} locale={locale} followers={a.followers} labels={L} />
            <span className="text-sm text-muted-foreground">{(a.quotes === 1 ? L.countOne : L.count).replace("{n}", formatNumber(a.quotes, locale))}</span>
          </div>
          {a.photoUrl && a.photoCredit && <p className="mt-3 text-xs text-muted-foreground">{L.photo}: {a.photoCredit}</p>}
        </header>
        <QuotesExplorer locale={locale} seed="a" of={a.slug} initial={first.slice(0, PAGE)} initialMore={first.length > PAGE} initialCat={null} topics={topics} authors={[]} labels={L} />
      </div>
    </QuotesFrame>
  );
}

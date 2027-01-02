import type { Metadata } from "next";
import { ArrowRight, Bell, BookOpen, Briefcase, Calculator, ClipboardCheck, ClipboardList, FileText, FolderOpen, GraduationCap, LifeBuoy, Megaphone, MessageSquareText, Quote, Search, Sparkles, UserRound, UsersRound } from "@/components/icons";
import { SathiLink } from "@/components/dashboard/sathi-link";
import Link from "@/components/ui/link";
import { tintOf } from "@/lib/content/tint";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { PageHero } from "@/components/ui/page-hero";
import { getNavTree } from "@/lib/content/queries";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { ENOUGH, relatedHits, search, searchIn, SEARCH_KINDS, type SearchHit, type SearchKind } from "@/lib/search";
import { scopeOf } from "@/lib/search/scope";
import { cn, href } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const { lang } = await params;
  const { q } = await searchParams;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: typeof q === "string" && q ? `${q} — ${t.ui.search}` : t.ui.search, robots: { index: false } };
}

const icons: Record<SearchKind, ReactNode> = {
  article: <FileText className="size-5" />,
  exam: <ClipboardCheck className="size-5" />,
  document: <FolderOpen className="size-5" />,
  category: <ArrowRight className="size-5" />,
  course: <GraduationCap className="size-5" />,
  guide: <BookOpen className="size-5" />,
  help: <LifeBuoy className="size-5" />,
  post: <MessageSquareText className="size-5" />,
  group: <UsersRound className="size-5" />,
  circular: <Megaphone className="size-5" />,
  person: <UserRound className="size-5" />,
  tool: <Calculator className="size-5" />,
  notice: <Bell className="size-5" />,
  survey: <ClipboardList className="size-5" />,
  opening: <Briefcase className="size-5" />,
  quote: <Quote className="size-5" />,
};

function Hit({ h, lang }: { h: SearchHit; lang: Locale }) {
  const t = getDict(lang);
  return (
    <li>
      <Link href={href(h.lang, h.path)} className="group flex gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft hover:shadow-hover transition">
        <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tintOf(h.kind)}`}>{icons[h.kind]}</span>
        <span className="min-w-0">
          <span className="text-xs font-medium text-muted-foreground">
            {t.ui.kinds[h.kind]}
            {h.lang !== lang && <span className="ml-2 rounded-full border border-border px-2 py-0.5">{h.lang === "en" ? "English" : "বাংলা"}</span>}
          </span>
          <span className="block text-lg font-semibold leading-snug group-hover:text-primary">{h.title}</span>
          {h.snippet && <span className="mt-1 line-clamp-2 text-[0.95rem] text-muted-foreground">{h.snippet}</span>}
        </span>
      </Link>
    </li>
  );
}

/** What is about the same in other words: comes after the page, and only when the words found little. */
async function Related({ q, lang, had }: { q: string; lang: Locale; had: SearchHit[] }) {
  const more = await relatedHits(q, lang, had);
  if (!more.length) return null;
  return (
    <section className="mt-8" data-related>
      <h2 className="mb-3 text-lg font-bold">{getDict(lang).ui.searchRelated}</h2>
      <ul className="flex flex-col gap-3">
        {more.map((h) => (
          <Hit key={h.id} h={h} lang={lang} />
        ))}
      </ul>
    </section>
  );
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const t = getDict(lang);
  const scope = scopeOf(sp.in);
  const [all, tree] = await Promise.all([scope ? searchIn(scope, q, lang, 30) : search(q, lang, 20), q ? Promise.resolve([]) : getNavTree()]);
  const bn = lang === "bn";
  const found = SEARCH_KINDS.filter((k) => all.some((h) => h.kind === k));
  const kind = typeof sp.kind === "string" && (found as string[]).includes(sp.kind) ? (sp.kind as SearchKind) : null;
  const hits = kind ? all.filter((h) => h.kind === kind) : SEARCH_KINDS.flatMap((k) => all.filter((h) => h.kind === k));
  const count = (k: SearchKind | null) => (k ? all.filter((h) => h.kind === k).length : all.length);
  const kindHref = (k: SearchKind | null) => href(lang, `/search?q=${encodeURIComponent(q)}${scope ? `&in=${scope}` : ""}${k ? `&kind=${k}` : ""}`);

  return (
    <>
      <PageHero title={t.ui.search} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.ui.search }]} narrow>
        <form action={href(lang, "/search")} method="get" className="mt-6 flex items-center gap-2 search-field p-1.5 pl-5">
          {scope && <input type="hidden" name="in" value={scope} />}
          <Search className="size-5 shrink-0 text-primary" />
          <input name="q" defaultValue={q} placeholder={t.ui.searchPlaceholder} aria-label={t.ui.search} className="h-11 min-w-0 flex-1 bg-transparent outline-none" enterKeyHint="search" />
          <VoiceButton />
          <button type="submit" className="rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
            {t.ui.search}
          </button>
        </form>
      </PageHero>

      <div className="mx-auto max-w-3xl px-4">
        {scope && (
          <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" data-search-scope={scope}>
            <span className="font-semibold">{t.ui.searchIn[scope]}</span>
            <Link href={href(lang, `/search?q=${encodeURIComponent(q)}`)} className="text-muted-foreground underline underline-offset-4 hover:text-foreground">
              {t.ui.searchEverywhere}
            </Link>
          </p>
        )}
        {q.trim().length >= 2 ? (
          <>
            {found.length > 1 ? (
              <nav aria-label={t.ui.results} className="nd-scroll-x mb-4 flex gap-2 overflow-x-auto" data-kinds>
                {([null, ...found] as (SearchKind | null)[]).map((k) => (
                  <Link
                    key={k ?? "all"}
                    href={kindHref(k)}
                    aria-current={kind === k ? "page" : undefined}
                    className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold", kind === k ? "bg-foreground text-background" : "bg-card shadow-soft hover:bg-muted")}
                  >
                    {k ? t.ui.kinds[k] : t.ui.searchAllKinds}
                    <span className={cn("text-xs tabular-nums", kind === k ? "text-background/70" : "text-muted-foreground")}>{formatNumber(count(k), lang)}</span>
                  </Link>
                ))}
              </nav>
            ) : (
              <p className="mb-4 text-sm text-muted-foreground">
                {t.ui.results}: {formatNumber(hits.length, lang)}
              </p>
            )}
            {hits.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.ui.searchEmpty}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {hits.map((h) => (
                  <Hit key={`${h.kind}-${h.id}`} h={h} lang={lang} />
                ))}
              </ul>
            )}
            <SathiLink question={q} className="mt-4 inline-flex items-center gap-2 rounded-full bg-card px-4 py-2.5 text-sm font-semibold shadow-soft hover:bg-muted">
              <Sparkles className="size-4" /> {t.ui.searchAsk}
            </SathiLink>
            {!scope && !kind && all.length < ENOUGH && (
              <Suspense fallback={null}>
                <Related q={q} lang={lang} had={all} />
              </Suspense>
            )}
          </>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tree.flatMap((s) =>
              s.categories.slice(0, 4).map((c) => (
                <Link key={`${s.slug}/${c.slug}`} href={href(lang, `/${s.slug}/${c.slug}`)} className="rounded-full border border-border bg-card px-4 py-2 text-sm shadow-soft hover:text-primary">
                  {bn ? c.nameBn : c.nameEn}
                </Link>
              )),
            )}
          </div>
        )}
      </div>
    </>
  );
}

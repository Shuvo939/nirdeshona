import type { Metadata } from "next";
import { ArrowRight, ClipboardCheck, FileText, FolderOpen, Search } from "lucide-react";
import Link from "@/components/ui/link";
import { tintOf } from "@/lib/content/tint";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { PageHero } from "@/components/ui/page-hero";
import { getNavTree } from "@/lib/content/queries";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { search, type SearchKind } from "@/lib/search";
import { href } from "@/lib/utils";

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
};

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const t = getDict(lang);
  const [hits, tree] = await Promise.all([search(q, lang, 20), q ? Promise.resolve([]) : getNavTree()]);
  const bn = lang === "bn";

  return (
    <>
      <PageHero title={t.ui.search} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.ui.search }]} narrow>
        <form action={href(lang, "/search")} method="get" className="mt-6 flex items-center gap-2 search-field p-1.5 pl-5">
          <Search className="size-5 shrink-0 text-primary" />
          <input name="q" defaultValue={q} placeholder={t.ui.searchPlaceholder} aria-label={t.ui.search} className="h-11 min-w-0 flex-1 bg-transparent outline-none" enterKeyHint="search" />
          <button type="submit" className="rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
            {t.ui.search}
          </button>
        </form>
      </PageHero>

      <div className="mx-auto max-w-3xl px-4">
        {q.trim().length >= 2 ? (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {t.ui.results}: {formatNumber(hits.length, lang)}
            </p>
            {hits.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.ui.searchEmpty}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {hits.map((h) => (
                  <li key={`${h.kind}-${h.id}`}>
                    <Link href={href(h.lang, h.path)} className="group flex gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft hover:shadow-hover transition">
                      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tintOf(h.kind)}`}>{icons[h.kind]}</span>
                      <span className="min-w-0">
                        <span className="text-xs font-medium text-muted-foreground">
                          {t.ui.kinds[h.kind]}
                          {h.lang !== lang && <span className="ml-2 rounded-full border border-border px-2 py-0.5">{h.lang === "en" ? "English" : "বাংলা"}</span>}
                        </span>
                        <span className="block text-lg font-semibold leading-snug group-hover:text-primary">{h.title}</span>
                        {h.snippet && <span className="mt-1 line-clamp-2 block text-[0.95rem] text-muted-foreground">{h.snippet}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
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

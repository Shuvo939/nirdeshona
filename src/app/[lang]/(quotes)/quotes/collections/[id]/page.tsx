import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { QuoteCard } from "@/components/quotes/quote-card";
import { QuotesFrame } from "@/components/quotes/quotes-frame";
import { SetHead } from "@/components/quotes/set-owner";
import Link from "@/components/ui/link";
import { getSessionUser } from "@/lib/auth/session";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getSet } from "@/lib/quotes/collections";
import { href } from "@/lib/utils";

const PAGE = 30;
const load = cache(async (lang: string, id: string, page: number) => {
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const user = await getSessionUser();
  return getSet(id, user?.id ?? null, lang, PAGE, (page - 1) * PAGE).catch(() => null);
});
const pageOf = (v: string | string[] | undefined) => Math.min(20, Math.max(1, Number(Array.isArray(v) ? v[0] : v) || 1));

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/quotes/collections/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  const s = await load(lang, id, pageOf((await searchParams).page));
  return { title: s?.name, robots: { index: false } };
}

/** One reader's collection: theirs, or anyone's once it is shared. */
export default async function CollectionPage({ params, searchParams }: PageProps<"/[lang]/quotes/collections/[id]">) {
  const { lang, id } = await params;
  const page = pageOf((await searchParams).page);
  const s = await load(lang, id, page);
  if (!isLocale(lang) || !s) notFound();
  const t = getDict(lang);
  const L = t.quotes;
  const count = L.count.replace("{n}", formatNumber(s.n, lang));
  const to = (p: number) => href(lang, `/quotes/collections/${s.id}${p > 1 ? `?page=${p}` : ""}`);
  const step = "inline-flex h-11 items-center rounded-full bg-card px-6 text-sm font-semibold shadow-soft hover:bg-muted";
  return (
    <QuotesFrame locale={lang}>
      <div className="flex flex-col gap-2 sm:gap-4">
        <SetHead id={s.id} name={s.name} isPublic={s.isPublic} own={s.own} note={s.own ? count : `${L.sets.by.replace("{name}", s.owner)} · ${count}`} locale={lang} labels={L} />
        {s.quotes.length === 0 && (
          <div className="flex flex-col items-center gap-4 rounded-2xl bg-card p-8 text-center shadow-soft">
            <p className="text-muted-foreground">{L.sets.empty}</p>
            <Link href={href(lang, "/quotes/all")} className="inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background">
              {L.browse}
            </Link>
          </div>
        )}
        {s.quotes.map((q) => (
          <QuoteCard key={q.id} q={q} locale={lang} labels={L} />
        ))}
        {s.n > PAGE && (
          <nav className="flex justify-center gap-2">
            {page > 1 && <Link href={to(page - 1)} className={step}>{L.sets.prev}</Link>}
            {page * PAGE < s.n && <Link href={to(page + 1)} className={step}>{L.sets.next}</Link>}
          </nav>
        )}
      </div>
    </QuotesFrame>
  );
}

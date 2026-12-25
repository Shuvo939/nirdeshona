import type { Metadata } from "next";
import { Megaphone, Paperclip, Pin } from "@/components/icons";
import { notFound } from "next/navigation";

import { KIND_TONE, kindOf } from "@/components/notices/kind";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { Pagination } from "@/components/ui/pagination";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { listNotices } from "@/lib/notices";
import { cn, href } from "@/lib/utils";

const PER_PAGE = 20;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || null;

export async function generateMetadata({ params }: PageProps<"/[lang]/notices">): Promise<Metadata> {
  const { lang } = await params;
  const N = getDict(isLocale(lang) ? lang : "bn").notices;
  return { title: N.title, description: N.text, alternates: { canonical: `/${lang}/notices` } };
}

/** Official notices, pinned first, then newest. */
export default async function NoticesPage({ params, searchParams }: PageProps<"/[lang]/notices">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const t = getDict(lang);
  const N = t.notices;
  const page = Math.max(1, Math.min(100, Number(one(sp.page)) || 1));
  const { rows, total } = await listNotices({ limit: PER_PAGE, offset: (page - 1) * PER_PAGE }).catch(() => ({ rows: [], total: 0 }));
  return (
    <>
      <PageHero title={N.title} text={N.text} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: N.title }]} narrow />
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4">
        {rows.length ? (
          <ul className="flex flex-col gap-3">
            {rows.map((n) => {
              const kind = kindOf(n.kind);
              const title = lang === "en" && n.titleEn ? n.titleEn : n.titleBn;
              return (
                <li key={n.id}>
                  <Link href={href(lang, `/notices/${n.slug}`)} className="group flex items-start gap-4 rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", KIND_TONE[kind])}>
                      <Megaphone className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground/80">{N.kind[kind]}</span>
                        {n.publishedAt && <time dateTime={n.publishedAt.toISOString()}>{formatDate(n.publishedAt, lang)}</time>}
                        {n.pinned && (
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Pin className="size-3.5" /> {N.pinned}
                          </span>
                        )}
                        {n.fileKey && <Paperclip className="size-3.5" aria-label={N.attachment} />}
                      </span>
                      <span className="mt-1 block font-semibold leading-snug group-hover:text-primary">{title}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-3xl bg-card p-8 text-center font-semibold shadow-soft">{N.empty}</p>
        )}
        <Pagination page={page} total={total} per={PER_PAGE} locale={lang} hrefFor={(p) => href(lang, "/notices") + (p > 1 ? `?page=${p}` : "")} />
      </div>
    </>
  );
}

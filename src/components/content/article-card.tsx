import Link from "next/link";

import type { ArticleCard as Card } from "@/lib/content/queries";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

export function articleHref(locale: Locale, a: Pick<Card, "sectionSlug" | "categorySlug" | "slug">) {
  return href(locale, `/${a.sectionSlug}/${a.categorySlug ?? "general"}/${a.slug}`);
}

export function ArticleCard({ a, locale }: { a: Card; locale: Locale }) {
  const t = getDict(locale);
  const cover = publicUrl(a.coverKey);
  return (
    <Link href={articleHref(locale, a)} className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
      )}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg font-semibold leading-snug group-hover:text-primary">{a.title}</h3>
        {a.excerpt && <p className="line-clamp-3 text-sm text-muted-foreground">{a.excerpt}</p>}
        <p className="mt-auto pt-2 text-xs text-muted-foreground">
          {a.publishedAt ? formatDate(a.publishedAt, locale) : ""} · {formatNumber(a.readingMinutes, locale)} {t.section.minutes}
        </p>
      </div>
    </Link>
  );
}

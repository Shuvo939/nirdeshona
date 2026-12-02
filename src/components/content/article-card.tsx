import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Icon } from "@/components/ui/icon";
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
    <Link
      href={articleHref(locale, a)}
      className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-float"
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
      ) : (
        <div className="relative grid aspect-[16/7] place-items-center overflow-hidden bg-secondary/70">
          <div className="blueprint__grid opacity-70" aria-hidden />
          <span className="relative grid size-12 place-items-center rounded-2xl bg-card text-primary shadow-soft">
            <Icon section={a.sectionSlug} className="size-6" />
          </span>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg font-semibold leading-snug transition group-hover:text-primary">{a.title}</h3>
        {a.excerpt && <p className="line-clamp-2 text-[0.95rem] leading-relaxed text-muted-foreground">{a.excerpt}</p>}
        <p className="mt-auto flex items-center gap-2 pt-3 text-xs text-muted-foreground">
          {a.publishedAt && <span>{formatDate(a.publishedAt, locale)}</span>}
          {a.publishedAt && <span aria-hidden>·</span>}
          <span>
            {formatNumber(a.readingMinutes, locale)} {t.section.minutes}
          </span>
          <ArrowUpRight className="ml-auto size-4 text-primary opacity-0 transition group-hover:opacity-100" />
        </p>
      </div>
    </Link>
  );
}

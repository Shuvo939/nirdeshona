import { ArrowUpRight } from "@/components/icons";
import Link from "@/components/ui/link";

import { Icon } from "@/components/ui/icon";
import { tintOf } from "@/lib/content/tint";
import type { ArticleCard as Card } from "@/lib/content/queries";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

export function articleHref(locale: Locale, a: Pick<Card, "sectionSlug" | "categorySlug" | "slug">) {
  return href(locale, `/${a.sectionSlug}/${a.categorySlug ?? "general"}/${a.slug}`);
}

/** Articles in the other language open inside the reader's language and carry a language badge. */
export function ArticleCard({ a, locale }: { a: Card; locale: Locale }) {
  const t = getDict(locale);
  const cover = publicUrl(a.coverKey);
  const foreign = a.locale !== locale;
  return (
    <Link
      href={articleHref(locale, a)}
      className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-hover"
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
      ) : (
        <ArticleCoverArt section={a.sectionSlug} seed={a.slug} />
      )}
      <div className="flex flex-1 flex-col gap-2 p-5">
        {foreign && <LangBadge locale={a.locale} />}
        <h3 lang={a.locale} className="text-lg leading-snug transition group-hover:text-primary">{a.title}</h3>
        {a.excerpt && <p lang={a.locale} className="line-clamp-2 text-[0.95rem] leading-relaxed text-muted-foreground">{a.excerpt}</p>}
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

/** Horizontal card: small cover on the left, title and meta on the right (sliders, saved lists). */
export function ArticleRow({ a, locale, className }: { a: Card; locale: Locale; className?: string }) {
  const t = getDict(locale);
  const cover = publicUrl(a.coverKey);
  const foreign = a.locale !== locale;
  return (
    <Link
      href={articleHref(locale, a)}
      className={`group flex min-w-0 gap-3 rounded-2xl border border-border bg-card p-2.5 shadow-soft transition hover:shadow-hover ${className ?? ""}`}
    >
      <span className="relative w-[5.5rem] shrink-0 overflow-hidden rounded-xl sm:w-28">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" loading="lazy" className="aspect-square size-full object-cover" />
        ) : (
          <span className={`grid aspect-square size-full place-items-center ${tintOf(a.sectionSlug)}`}>
            <Icon section={a.sectionSlug} className="size-7" />
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col py-0.5 pr-1">
        {foreign && (
          <span className="mb-1">
            <LangBadge locale={a.locale} />
          </span>
        )}
        <span lang={a.locale} className="line-clamp-2 font-semibold leading-snug transition group-hover:text-primary">
          {a.title}
        </span>
        {a.excerpt && (
          <span lang={a.locale} className="mt-1 line-clamp-1 text-[13px] text-muted-foreground">
            {a.excerpt}
          </span>
        )}
        <span className="mt-auto flex items-center gap-1.5 overflow-hidden whitespace-nowrap pt-1.5 text-xs text-muted-foreground">
          {a.publishedAt && <span>{formatDate(a.publishedAt, locale)}</span>}
          {a.publishedAt && <span aria-hidden>·</span>}
          <span>
            {formatNumber(a.readingMinutes, locale)} {t.section.minutes}
          </span>
        </span>
      </span>
    </Link>
  );
}

const TINTS = [
  "from-secondary via-secondary to-accent-soft",
  "from-accent-soft via-secondary to-secondary",
  "from-secondary to-muted",
  "from-muted via-secondary to-accent-soft",
] as const;

/** Calm generated cover for articles without an image: tinted paper, guide star and the section icon. */
export function ArticleCoverArt({ section, seed, className }: { section: string; seed: string; className?: string }) {
  let n = 0;
  for (let i = 0; i < seed.length; i++) n = (n * 31 + seed.charCodeAt(i)) | 0;
  n = Math.abs(n);
  return (
    <div className={`relative aspect-[16/9] overflow-hidden bg-gradient-to-br ${TINTS[n % TINTS.length]} ${className ?? ""}`} aria-hidden>
      <div className="blueprint__grid opacity-60" />
      <span className="absolute -bottom-6 -right-4 text-primary/[0.09] transition duration-500 group-hover:scale-105" style={{ rotate: `${(n % 24) - 12}deg` }}>
        <Icon section={section} className="size-40" />
      </span>
      <svg viewBox="0 0 32 32" className="absolute size-16 text-accent/40" style={{ left: `${12 + (n % 45)}%`, top: `${14 + (n % 30)}%` }}>
        <path d="M16 3.5l3.2 9.3 9.3 3.2-9.3 3.2L16 28.5l-3.2-9.3L3.5 16l9.3-3.2z" fill="currentColor" />
      </svg>
      <span className={`absolute left-4 top-4 grid size-11 place-items-center rounded-2xl bg-card shadow-soft`}>
        <span className={`grid size-full place-items-center rounded-2xl ${tintOf(section)}`}>
        <Icon section={section} className="size-5" />
        </span>
      </span>
    </div>
  );
}

/** "English" / "বাংলা" chip for content shown in the reader's other language. */
export function LangBadge({ locale, className }: { locale: string; className?: string }) {
  return (
    <span className={`w-fit rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold text-muted-foreground ${className ?? ""}`}>
      {locale === "en" ? "English" : "বাংলা"}
    </span>
  );
}

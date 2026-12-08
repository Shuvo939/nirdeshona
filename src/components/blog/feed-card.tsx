import { Eye, Heart, MessageCircle } from "lucide-react";

import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { profileHref } from "@/lib/profile/link";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

/** A feed post as it travels to the browser (dates as ISO strings). */
export type FeedPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverKey: string | null;
  readingMinutes: number;
  publishedAt: string | null;
  locale: string;
  views: number;
  sectionSlug: string;
  categorySlug: string | null;
  categoryName: string | null;
  author: { id: string; name: string; image: string | null; username: string | null } | null;
  reactions: number;
  comments: number;
};

export type FeedCardLabels = { read: string; reactions: string; comments: string; views: string; minutes: string; team: string };

export const postHref = (locale: Locale, p: Pick<FeedPost, "sectionSlug" | "categorySlug" | "slug">) => href(locale, `/${p.sectionSlug}/${p.categorySlug ?? "general"}/${p.slug}`);

/** Social-style post card: who wrote it and when, the title and opening, the cover, then the counts. */
export function FeedCard({ p, locale, labels }: { p: FeedPost; locale: Locale; labels: FeedCardLabels }) {
  const url = postHref(locale, p);
  const cover = publicUrl(p.coverKey);
  const n = (v: number) => formatNumber(v, locale);
  return (
    <article className="rounded-2xl border border-border bg-card shadow-soft">
      <header className="flex items-center gap-3 px-4 pt-4 sm:px-5">
        {p.author ? (
          <Link href={profileHref(locale, p.author)} className="shrink-0">
            <UserAvatar name={p.author.name} image={p.author.image} className="size-10 text-sm" />
          </Link>
        ) : (
          <UserAvatar name={labels.team} className="size-10 text-sm" />
        )}
        <div className="min-w-0 flex-1">
          {p.author ? (
            <Link href={profileHref(locale, p.author)} className="block truncate text-[15px] font-semibold hover:underline">
              {p.author.name}
            </Link>
          ) : (
            <span className="block truncate text-[15px] font-semibold">{labels.team}</span>
          )}
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {p.publishedAt && <time dateTime={p.publishedAt}>{formatDate(p.publishedAt, locale)}</time>}
            {p.categoryName && (
              <>
                <span aria-hidden>·</span>
                <Link href={href(locale, `/${p.sectionSlug}/${p.categorySlug}`)} className="truncate hover:text-foreground hover:underline">
                  {p.categoryName}
                </Link>
              </>
            )}
            <span aria-hidden>·</span>
            <span className="shrink-0">
              {n(p.readingMinutes)} {labels.minutes}
            </span>
          </span>
        </div>
      </header>

      <Link href={url} className="group block px-4 pb-3 pt-3 sm:px-5">
        <h3 lang={p.locale} className="text-lg font-bold leading-snug transition group-hover:text-primary sm:text-xl">
          {p.title}
        </h3>
        {p.excerpt && (
          <p lang={p.locale} className="mt-1.5 line-clamp-3 text-[15px] leading-relaxed text-muted-foreground">
            {p.excerpt}
          </p>
        )}
      </Link>
      {cover && (
        <Link href={url} className="block px-4 sm:px-5" tabIndex={-1} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt="" loading="lazy" className="aspect-[16/9] w-full rounded-xl border border-border object-cover" />
        </Link>
      )}

      <footer className="mt-3 flex items-center gap-4 border-t border-border px-4 py-2.5 text-sm text-muted-foreground sm:px-5">
        <span className="inline-flex items-center gap-1.5" title={labels.reactions}>
          <Heart className="size-4" /> {n(p.reactions)}
        </span>
        <span className="inline-flex items-center gap-1.5" title={labels.comments}>
          <MessageCircle className="size-4" /> {n(p.comments)}
        </span>
        <span className="inline-flex items-center gap-1.5" title={labels.views}>
          <Eye className="size-4" /> {n(p.views)}
        </span>
        <Link href={url} className="ml-auto rounded-full px-3 py-1 text-sm font-semibold text-foreground transition hover:bg-muted">
          {labels.read} →
        </Link>
      </footer>
    </article>
  );
}

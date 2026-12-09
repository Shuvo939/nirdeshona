import { Bookmark, ChevronDown, Flame, Home, NotebookPen, PenLine, Rss, SquarePen } from "lucide-react";

import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { activeWriters, feedPosts, popularPosts, toFeedPost } from "@/lib/blog/feed";
import { TINTS } from "@/lib/content/tint";
import { formatNumber, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";
import { href } from "@/lib/utils";

import { BlogFeed } from "./feed";
import { postHref } from "@/components/blog/feed-post";

type Category = { id: string; slug: string; nameBn: string; nameEn: string };

/**
 * The blog's home, laid out like a social feed: menu and topics on the left, the feed in the
 * middle, popular posts and writers on the right. Phones get the feed with topic chips.
 */
export async function BlogHome({ locale, sectionId, categories, counts }: { locale: Locale; sectionId: string; categories: Category[]; counts: Map<string, number> }) {
  const t = getDict(locale);
  const F = t.blog.feed;
  const [first, popular, writers] = await Promise.all([
    feedPosts({ locale, sectionId, sort: "latest", limit: 11 }).catch(() => []),
    popularPosts(locale, sectionId, 5).catch(() => []),
    activeWriters(sectionId, 5).catch(() => []),
  ]);
  const n = (v: number) => formatNumber(v, locale);
  const topics = categories.map((c) => ({ slug: c.slug, name: pick(c, "name", locale) }));
  const cardLabels = { read: F.read, minutes: t.section.minutes, team: F.team, seeMore: F.seeMore, readFull: F.readFull, options: F.options, hide: F.hide, showLess: F.showLess, report: F.report, photos: F.photos };
  const blogPath = href(locale, "/blog");
  const loginHref = `${href(locale, "/login")}?next=${encodeURIComponent(blogPath)}`;

  const side = "rounded-2xl border border-border bg-card p-4 shadow-soft";
  const navItem = "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]";
  const chip = (i: number) => `grid size-8 shrink-0 place-items-center rounded-lg ${TINTS[i % TINTS.length]}`;

  const composer = (
    <Link href={href(locale, "/write/new")} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft transition hover:shadow-hover sm:p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full tint-rose">
        <SquarePen className="size-5" />
      </span>
      <span className="min-w-0 flex-1 truncate rounded-full bg-muted px-4 py-2.5 text-sm text-muted-foreground">{F.composer}</span>
    </Link>
  );

  const popularList = (
    <ol className="flex flex-col gap-1">
      {popular.map((p, i) => (
        <li key={p.id}>
          <Link href={postHref(locale, p)} className="group flex gap-3 rounded-xl p-2 transition hover:bg-muted">
            <span className="font-display text-2xl leading-none text-muted-foreground/60">{n(i + 1)}</span>
            <span className="min-w-0">
              <span className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary">{p.title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {n(p.views)} {F.views}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="feed-canvas mx-auto grid max-w-7xl items-start gap-6 px-4 pt-4 sm:pt-6 lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:grid-cols-[14.5rem_minmax(0,1fr)_19rem]">
      {/* left: menu + topics */}
      <aside className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] flex-col gap-4 overflow-y-auto pb-2 lg:flex">
        <nav className="flex flex-col gap-0.5">
          <span className={`${navItem} bg-foreground/[0.06] font-semibold`}>
            <span className={chip(0)}>
              <Home className="size-4" />
            </span>
            {F.feedHome}
          </span>
          <Link href={href(locale, "/write/new")} className={navItem}>
            <span className={chip(5)}>
              <PenLine className="size-4" />
            </span>
            {t.blog.write}
          </Link>
          <Link href={href(locale, "/write")} className={navItem}>
            <span className={chip(3)}>
              <NotebookPen className="size-4" />
            </span>
            {t.blog.myWriting}
          </Link>
          <Link href={href(locale, "/dashboard/saved")} className={navItem}>
            <span className={chip(4)}>
              <Bookmark className="size-4" />
            </span>
            {F.saved}
          </Link>
          <a href={href(locale, "/rss.xml")} className={navItem}>
            <span className={chip(2)}>
              <Rss className="size-4" />
            </span>
            RSS
          </a>
        </nav>
        {categories.length > 0 && (
          <div>
            <p className="mb-1 px-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{F.topics}</p>
            <ul className="flex flex-col gap-0.5">
              {categories.map((c, i) => (
                <li key={c.id}>
                  <Link href={href(locale, `/blog/${c.slug}`)} className={`${navItem} justify-between py-1.5 text-sm`}>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className={`size-2 shrink-0 rounded-full ${TINTS[i % TINTS.length]}`} style={{ backgroundColor: "currentColor" }} />
                      <span className="truncate">{pick(c, "name", locale)}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">{n(counts.get(c.id) ?? 0)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      {/* middle: the feed */}
      <div className="mx-auto w-full max-w-2xl min-w-0">
        <BlogFeed
          locale={locale}
          initial={first.slice(0, 10).map((p) => toFeedPost(p, locale))}
          initialMore={first.length > 10}
          topics={topics}
          labels={{ ...cardLabels, forYou: F.forYou, latest: F.latest, popular: F.popular, all: F.all, loadMore: F.loadMore, loading: F.loading, empty: F.empty, error: F.error, hidden: F.hidden, undo: F.undo }}
          community={{ ...t.community, copyLink: t.ui.copyLink }}
          loginHref={loginHref}
          signupHref={href(locale, "/signup")}
          top={
            <>
              {composer}
              {popular.length > 0 && (
                <details className={`group ${side} xl:hidden`}>
                  <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
                    <Flame className="size-4 text-warning" /> <span className="flex-1">{F.popularPosts}</span>
                    <ChevronDown className="size-4 text-muted-foreground transition group-open:rotate-180" />
                  </summary>
                  <div className="mt-2">{popularList}</div>
                </details>
              )}
            </>
          }
        />
      </div>

      {/* right: popular + writers + call to write */}
      <aside className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] flex-col gap-4 overflow-y-auto pb-2 xl:flex">
        {popular.length > 0 && (
          <section className={side}>
            <h2 className="mb-2 flex items-center gap-2 text-base font-semibold">
              <Flame className="size-4 text-warning" /> {F.popularPosts}
            </h2>
            {popularList}
          </section>
        )}
        {writers.length > 0 && (
          <section className={side}>
            <h2 className="mb-2 text-base font-semibold">{F.writers}</h2>
            <ul className="flex flex-col gap-1">
              {writers.map((w) => (
                <li key={w.id}>
                  <Link href={profileHref(locale, w)} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-muted">
                    <UserAvatar name={w.name} image={w.image} className="size-9 text-xs" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{w.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {n(w.posts)} {F.posts}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="hero-pattern rounded-2xl p-5 text-white">
          <p className="font-display text-lg leading-snug">{t.blog.cta}</p>
          <p className="mt-1 text-sm text-white/80">{t.blog.ctaText}</p>
          <Link href={href(locale, "/write")} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent">
            <PenLine className="size-4" /> {t.blog.ctaButton}
          </Link>
        </section>
      </aside>
    </div>
  );
}

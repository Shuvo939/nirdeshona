import type React from "react";
import { ChevronDown, Flame, Rss } from "lucide-react";

import { CommunityComposer, RulesCard } from "@/components/social/composer";
import { CommunityFrame } from "@/components/social/frame";

import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  activeWriters,
  feedPosts,
  popularPosts,
  toFeedPost,
} from "@/lib/blog/feed";
import { TINTS } from "@/lib/content/tint";
import { formatNumber, pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";
import { href } from "@/lib/utils";

import { BlogFeed } from "./feed";
import { threadCardLabels } from "@/lib/feed/labels";
import { FEED_KINDS, KIND_PREFIX, mixedByIds, mixedOrder } from "@/lib/feed/mixed";
import { feedLabels } from "./feed-labels";
import { postHref } from "@/components/blog/feed-post";

type Category = { id: string; slug: string; nameBn: string; nameEn: string };

/**
 * The blog's home, laid out like a social feed: menu and topics on the left, the feed in the
 * middle, popular posts and writers on the right. Phones get the feed with topic chips.
 */
export async function BlogHome({
  locale,
  sectionId,
  categories,
  counts,
  community = false,
  extra,
}: {
  locale: Locale;
  sectionId: string;
  categories: Category[];
  counts: Map<string, number>;
  /** The community home: same feed, with the ask / write / group composer and no topic list. */
  community?: boolean;
  /** Shown under the composer (the community home puts new questions here). */
  extra?: React.ReactNode;
}) {
  const t = getDict(locale);
  const F = t.blog.feed;
  const [first, popular, writers, mixedFirst] = await Promise.all([
    community ? Promise.resolve([]) : feedPosts({ locale, sectionId, sort: "latest", limit: 11 }).catch(() => []),
    popularPosts(locale, sectionId, 5).catch(() => []),
    activeWriters(sectionId, 5).catch(() => []),
    // The community home starts with the newest of everything (the same for all; likes load per reader).
    community
      ? mixedOrder({ locale, blogSectionId: sectionId, sort: "latest", viewer: null })
          .then((ids) => mixedByIds(ids.slice(0, 11), null, locale))
          .catch(() => [])
      : Promise.resolve([]),
  ]);
  const threadLabels = threadCardLabels(t);
  const n = (v: number) => formatNumber(v, locale);
  // The community feed's chips are its tabs (members' posts, groups, tutors, Q&A, blog); the blog's are its topics.
  const topics = community
    ? FEED_KINDS.map((k) => ({ slug: KIND_PREFIX + k, name: t.feed.kinds[k] }))
    : categories.map((c) => ({
        slug: c.slug,
        name: pick(c, "name", locale),
      }));
  const blogPath = href(locale, community ? "/community" : "/blog");
  const loginHref = `${href(locale, "/login")}?next=${encodeURIComponent(blogPath)}`;

  const side = "rounded-2xl border border-border bg-card p-4 shadow-soft";
  const navItem =
    "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-medium transition hover:bg-foreground/[0.05]";

  // The blog is written by the team (in the console); members post in the community feed.
  const composer = community ? <CommunityComposer locale={locale} /> : null;

  const popularList = (
    <ol className="flex flex-col gap-1">
      {popular.map((p, i) => (
        <li key={p.id}>
          <Link
            href={postHref(locale, p)}
            className="group flex gap-3 rounded-xl p-2 transition hover:bg-muted"
          >
            <span className="font-display text-2xl leading-none text-muted-foreground/60">
              {n(i + 1)}
            </span>
            <span className="min-w-0">
              <span className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary">
                {p.title}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {n(p.views)} {F.views}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );

  const topicsRail = categories.length > 0 && (
    <div>
      <p className="mb-1 flex items-center justify-between px-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {F.topics}
        <a
          href={href(locale, "/rss.xml")}
          title="RSS"
          className="rounded p-0.5 hover:text-foreground"
        >
          <Rss className="size-3.5" />
        </a>
      </p>
      <ul className="flex flex-col gap-0.5">
        {categories.map((c, i) => (
          <li key={c.id}>
            <Link
              href={href(locale, `/blog/${c.slug}`)}
              className={`${navItem} justify-between py-1.5 text-sm`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`size-2 shrink-0 rounded-full ${TINTS[i % TINTS.length]}`}
                  style={{ backgroundColor: "currentColor" }}
                />
                <span className="truncate">{pick(c, "name", locale)}</span>
              </span>
              <span className="text-xs text-muted-foreground">
                {n(counts.get(c.id) ?? 0)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  const rail = (
    <>
      {community && <RulesCard locale={locale} />}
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
                <Link
                  href={profileHref(locale, w)}
                  className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-muted"
                >
                  <UserAvatar
                    name={w.name}
                    image={w.image}
                    className="size-9 text-xs"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {w.name}
                    </span>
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
    </>
  );

  return (
    <CommunityFrame locale={locale} left={community ? undefined : topicsRail} right={rail}>
      <BlogFeed
        stateKey={`${community ? "community" : "blog"}-${locale}`}
        locale={locale}
        initial={community ? mixedFirst.slice(0, 10) : first.slice(0, 10).map((p) => toFeedPost(p, locale))}
        initialMore={community ? mixedFirst.length > 10 : first.length > 10}
        mix={community}
        story={!community}
        threadLabels={threadLabels}
        topics={topics}
        {...feedLabels(t)}
        loginHref={loginHref}
        signupHref={href(locale, "/signup")}
        top={
          <>
            {composer}
            {extra}
            {popular.length > 0 && (
              <details className={`group ${side} xl:hidden`}>
                <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
                  <Flame className="size-4 text-warning" />{" "}
                  <span className="flex-1">{F.popularPosts}</span>
                  <ChevronDown className="size-4 text-muted-foreground transition group-open:rotate-180" />
                </summary>
                <div className="mt-2">{popularList}</div>
              </details>
            )}
          </>
        }
      />
    </CommunityFrame>
  );
}

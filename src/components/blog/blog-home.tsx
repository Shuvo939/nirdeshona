import type React from "react";
import { SocialSubnav } from "@/components/social/social-tabs";
import { Flame, Rss } from "@/components/icons";

import { CommunityComposer, RulesCard } from "@/components/social/composer";
import { ScopeSearch } from "@/components/social/scope-search";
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
import { cn, href } from "@/lib/utils";

import { BlogFeed } from "./feed";
import { threadCardLabels } from "@/lib/feed/labels";
import { mixedByIds, mixedOrder } from "@/lib/feed/mixed";
import { feedActivities } from "@/lib/feed/activity";
import { activityItem } from "@/lib/feed/activity-item";
import { weave } from "@/lib/feed/activity-rules";
import { feedLabels } from "./feed-labels";
import { postHref } from "@/components/blog/feed-post";
import type { FeedPost } from "@/components/blog/feed-card";
import { WriteLauncher } from "./write-launcher";
import type { SessionUser } from "@/lib/auth/session";
import { forYouPage } from "@/lib/blog/for-you";
import { BlogPageHeader } from "@/components/blog/blog-page-header";

// A fresh ranking seed per page render (the browser keeps it for the next pages).
const newSeed = () => Math.random().toString(36).slice(2, 10);

type Category = { id: string; slug: string; nameBn: string; nameEn: string };
/** One topic of the blog, with the topic it belongs to and the ones below it. */
type Topic = { id: string; slug: string; name: string; text: string | null; top: Category; kids: Category[] };

const chip = "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition";

/** The top of a topic: its name and number of posts, the topics below it; phones, without the sidebar, get the other topics too. */
function TopicTop({ locale, topic, categories, counts, labels }: { locale: Locale; topic: Topic; categories: Category[]; counts: Map<string, number>; labels: { blog: string; all: string; topics: string; posts: string } }) {
  const n = (v: number) => formatNumber(v, locale);
  const sub = topic.kids.length > 0;
  return (
    <section className="flex flex-col gap-3 bg-card p-4 shadow-soft sm:rounded-2xl sm:p-5">
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href={href(locale, "/blog")} className="hover:text-foreground">
            {labels.blog}
          </Link>
          {topic.top.id !== topic.id && (
            <>
              {" · "}
              <Link href={href(locale, `/blog/${topic.top.slug}`)} className="hover:text-foreground">
                {pick(topic.top, "name", locale)}
              </Link>
            </>
          )}
        </p>
        <h1 className="mt-0.5 text-2xl font-bold">{topic.name}</h1>
        {topic.text && <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{topic.text}</p>}
        <p className="mt-1 text-sm text-muted-foreground">{labels.posts.replace("{n}", n(counts.get(topic.id) ?? 0))}</p>
      </div>
      {sub && (
        <nav aria-label={pick(topic.top, "name", locale)} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ ...topic.top, label: labels.all }, ...topic.kids.map((k) => ({ ...k, label: pick(k, "name", locale) }))].map((k) => (
            <Link key={k.id} href={href(locale, `/blog/${k.slug}`)} aria-current={k.id === topic.id ? "page" : undefined} className={cn(chip, k.id === topic.id ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10")}>
              {k.label}
              {k.id !== topic.top.id && (counts.get(k.id) ?? 0) > 0 && <span className="ml-1 opacity-60">{n(counts.get(k.id) ?? 0)}</span>}
            </Link>
          ))}
        </nav>
      )}
      <nav aria-label={labels.topics} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto border-t border-border px-4 pt-3 lg:hidden">
        {categories.map((c) => (
          <Link key={c.id} href={href(locale, `/blog/${c.slug}`)} aria-current={c.id === topic.top.id ? "page" : undefined} className={cn(chip, c.id === topic.top.id ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10")}>
            {pick(c, "name", locale)}
          </Link>
        ))}
      </nav>
    </section>
  );
}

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
  kind,
  composerOverride,
  right,
  search,
  viewer,
  topic,
}: {
  /** Only this topic's posts (/blog/<topic>). */
  topic?: Topic;
  /** A signed-in reader: their own "for you" first page is ranked here, so nothing swaps after load. */
  viewer?: SessionUser | null;
  /** One section of the community feed only (groups): the same personalised feed, just that kind. */
  kind?: "groups";
  composerOverride?: React.ReactNode;
  right?: React.ReactNode;
  /** The search box beside "For you" on computers. */
  search?: React.ReactNode;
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
  const seed = newSeed();
  const own = viewer ? await forYouPage({ locale, offset: 0, seed, mix: community, cat: kind ? `k:${kind}` : undefined, signals: {} }, viewer).catch(() => null) : null;
  const [first, popular, writers, mixedFirst, cards] = await Promise.all([
    community || own ? Promise.resolve([]) : feedPosts({ locale, sectionId, categoryId: topic?.id, sort: "latest", limit: 11 }).catch(() => []),
    popularPosts(locale, sectionId, 5).catch(() => []),
    activeWriters(sectionId, 5).catch(() => []),
    // The community home a visitor sees: fresh, lively and varied, with things to do in between (the same for all).
    community && !own
      ? mixedOrder({ locale, blogSectionId: sectionId, sort: "foryou", viewer: null, seed, kind: kind ?? null })
          .then((ids) => mixedByIds(ids.slice(0, 11), null, locale))
          .catch(() => [])
      : Promise.resolve([]),
    community && !own && !kind ? feedActivities({ locale, page: 0, seed, userId: null, study: null, cached: true }).catch(() => []) : Promise.resolve([]),
  ]);
  const threadLabels = threadCardLabels(t);
  const n = (v: number) => formatNumber(v, locale);
  // The community feed is one personalised mix (no kind chips; ⚙ tunes it); the blog's chips are its topics.
  const topics = community
    ? []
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
  const BP = F.page;
  const totalPosts = [...counts.values()].reduce((a, b) => a + b, 0);
  // The blog itself opens like a Facebook page (the community keeps its composer instead).
  const composer =
    composerOverride ??
    (community ? (
      <CommunityComposer locale={locale} />
    ) : topic ? (
      <TopicTop locale={locale} topic={topic} categories={categories} counts={counts} labels={{ blog: BP.name, all: t.section.allIn, topics: F.topics, posts: BP.posts }} />
    ) : (
      <BlogPageHeader
        name={BP.name}
        lead={BP.lead}
        stats={[BP.posts.replace("{n}", n(totalPosts)), BP.topics.replace("{n}", n(categories.length)), ...(writers.length ? [BP.writers.replace("{n}", n(writers.length))] : [])]}
        write={(cls) => <WriteLauncher lang={locale} label={BP.write} B={t.blog} closed={{ title: t.feed.blogClosedTitle, text: t.feed.blogClosedText, toFeed: t.feed.toFeed }} className={cls} />}
        shareLabel={BP.share}
        copiedLabel={BP.copied}
        url={href(locale, "/blog")}
      />
    ));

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
              aria-current={topic?.top.id === c.id ? "page" : undefined}
              className={cn(navItem, "justify-between py-1.5 text-sm", topic?.top.id === c.id && "bg-foreground/[0.06] font-semibold")}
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
      {writers.length > 1 && (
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
    <CommunityFrame locale={locale} left={community ? undefined : topicsRail} right={right ?? rail}>
      <BlogFeed
        stateKey={`${community ? "community" : "blog"}${kind ? `-${kind}` : ""}${topic ? `-${topic.slug}` : ""}-${locale}`}
        fixedCat={kind ? `k:${kind}` : topic?.slug}
        locale={locale}
        initial={own ? (own.items as FeedPost[]) : community ? weave<FeedPost, FeedPost>(mixedFirst.slice(0, 10), cards.map(activityItem)) : first.slice(0, 10).map((p) => toFeedPost(p, locale))}
        initialMore={own ? own.more : community ? mixedFirst.length > 10 : first.length > 10}
        personal={own ? { seed, start: "choices" in own ? own.choices : null } : undefined}
        mix={community}
        nav={community ? <><SocialSubnav inline locale={locale} name={t.social.name} labels={{ feed: t.social.feed, groups: t.social.groups, blog: t.social.blog }} />{search ?? <ScopeSearch locale={locale} scope="posts" label={t.groups.searchPosts} />}</> : undefined}
        threadLabels={threadLabels}
        topics={topics}
        {...feedLabels(t)}
        loginHref={loginHref}
        signupHref={href(locale, "/signup")}
        top={
          <>
            {composer}
            {extra}
          </>
        }
      />
    </CommunityFrame>
  );
}

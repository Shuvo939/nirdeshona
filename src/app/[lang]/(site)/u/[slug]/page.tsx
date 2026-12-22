import type { Metadata } from "next";
import { Award, BadgeCheck, CalendarDays, ClipboardCheck, Eye, Flame, GraduationCap, Heart, MapPin, Medal, MessageSquare, PenLine, Sparkles, Trophy } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { ReactNode } from "react";

import { BlogFeed } from "@/components/blog/feed";
import { ThreadCard } from "@/components/feed/thread-card";
import { threadCardLabels } from "@/lib/feed/labels";
import { memberPosts } from "@/lib/feed/mixed";
import { feedLabels } from "@/components/blog/feed-labels";
import { MessageButton } from "@/components/messages/message-ui";
import { FollowPerson } from "@/components/people/follow-person";
import { followCounts } from "@/lib/people/follows";
import { ProfileActions } from "@/components/profile/profile-actions";
import { PageHero } from "@/components/ui/page-hero";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { UserAvatar } from "@/components/ui/user-avatar";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { feedPosts, toFeedPost } from "@/lib/blog/feed";
import { canMessage } from "@/lib/messages";
import { formatDate, formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { currentStreak, getPublicProfile, profileActivity, profileCertificates, profileComments, profileStats, profileTopics } from "@/lib/profile";
import { awardedBadges, pointsOf } from "@/lib/points";
import { ruleBadges, type RuleBadge } from "@/lib/points/badges";
import { badgeRules, getSettings } from "@/lib/settings";
import { groupTotals, levelOf, POINT_GROUPS } from "@/lib/points/rules";
import { profileHref } from "@/lib/profile/link";
import { cn, href } from "@/lib/utils";
import { JsonLd } from "@/components/seo/json-ld";
import { profileLd } from "@/lib/seo/json-ld";

export async function generateMetadata({ params }: PageProps<"/[lang]/u/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = await getPublicProfile(slug).catch(() => null);
  if (!p || p.banned || !isLocale(lang)) return { robots: { index: false } };
  return {
    title: p.username ? `${p.name} (@${p.username})` : p.name,
    description: p.bio ?? undefined,
    alternates: { canonical: profileHref(lang, p) },
    // Members who haven't picked a username stay out of search results.
    robots: p.username ? undefined : { index: false },
    openGraph: { type: "profile", images: p.image ? [p.image] : undefined },
  };
}

function requestTime() {
  return Date.now();
}

const STAT_TINTS = ["tint-violet", "tint-blue", "tint-rose", "tint-teal", "tint-green", "tint-amber", "tint-amber", "tint-rose"];

export default async function PublicProfilePage({ params }: PageProps<"/[lang]/u/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const p = await getPublicProfile(slug).catch(() => null);
  if (!p) notFound();
  // One canonical address: once a username exists, /u/<id> redirects to /u/<username>.
  if (p.username && decodeURIComponent(slug) !== p.username) permanentRedirect(profileHref(locale, p));

  const t = getDict(locale);
  const P = t.profile;
  const viewer = await getSessionUser();
  const self = viewer?.id === p.id;
  const n = (v: number) => formatNumber(v, locale);

  if (p.banned && !(viewer && roleAtLeast(viewer.role, "editor"))) {
    return (
      <>
        <PageHero title={p.name} crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: P.members }]} />
        <p className="mx-auto max-w-3xl px-4 pb-6 text-muted-foreground">{P.blocked}</p>
      </>
    );
  }

  const [posts, stats, articles, comments, certs, topics, activity, points, awarded] = await Promise.all([
    memberPosts(p.id, viewer ? { id: viewer.id, staff: roleAtLeast(viewer.role, "teacher") } : null, locale, 20).catch(() => []),
    profileStats(p.id),
    feedPosts({ locale, authorId: p.id, sort: "latest", limit: 11 }).catch(() => []),
    profileComments(p.id, 5),
    profileCertificates(p.id, 6),
    profileTopics(p.id),
    profileActivity(p.id, 84),
    pointsOf(p.id).catch(() => null),
    awardedBadges(p.id).catch(() => []),
  ]);
  const level = levelOf(points?.total ?? 0);
  const now = requestTime();
  const streak = currentStreak(activity, new Date(now));
  const activeDays = Object.keys(activity).length;
  const staff = roleAtLeast(p.role, "teacher");
  // The button shows only when the rules let this viewer write (minor safety, blocks, the member's setting).
  const [dm, follows] = await Promise.all([
    viewer && !self ? canMessage(viewer.id, p.id).catch(() => null) : null,
    followCounts(p.id).catch(() => ({ followers: 0, following: 0 })),
  ]);
  const loginHref = `${href(locale, "/login")}?next=${encodeURIComponent(profileHref(locale, p))}`;

  const dark = "border-foreground/15 bg-foreground text-background";
  const look: Record<RuleBadge, { icon: ReactNode; tone: string }> = {
    team: { icon: <BadgeCheck className="size-4" />, tone: dark },
    editor: { icon: <BadgeCheck className="size-4" />, tone: dark },
    teacher: { icon: <GraduationCap className="size-4" />, tone: dark },
    writer: { icon: <PenLine className="size-4" />, tone: "border-border bg-card" },
    finisher: { icon: <Award className="size-4" />, tone: "border-warning/30 bg-accent-soft text-warning" },
    examiner: { icon: <ClipboardCheck className="size-4" />, tone: "border-border bg-card" },
    voice: { icon: <MessageSquare className="size-4" />, tone: "border-border bg-card" },
  };
  const badges: { label: string; icon: ReactNode; tone: string }[] = [
    { label: `${t.points.level.replace("{n}", n(level.level))} · ${level.name[locale]}`, icon: <Trophy className="size-4" />, tone: "border-border bg-card" },
    // What the points are for: learning, helping, creating (only the parts with points).
    ...(points
      ? POINT_GROUPS.map((g) => [g, groupTotals(points.counts, points.weights)[g]] as const)
          .filter(([, v]) => v > 0)
          .map(([g, v]) => ({ label: `${t.points.groups[g]} ${n(v)}`, icon: <Trophy className="size-4 opacity-60" />, tone: "border-border bg-card" }))
      : []),
    ...ruleBadges(p.role, stats, badgeRules(await getSettings())).map((k) => ({ label: P.badges[k], ...look[k] })),
    ...awarded.map((b) => ({ label: locale === "en" ? b.labelEn : b.labelBn, icon: <Medal className="size-4" />, tone: "border-warning/30 bg-accent-soft text-warning" })),
  ];

  const facts = [
    p.district && { icon: <MapPin className="size-4" />, label: P.district, value: p.district },
  ].filter(Boolean) as { icon: ReactNode; label: string; value: string }[];

  const levelName = locale === "bn" ? p.levelBn : p.levelEn;
  const headline = [levelName, p.institution].filter(Boolean).join(" · ");

  const statCards: { icon: ReactNode; value: number; label: string }[] = [
    { icon: <PenLine className="size-4" />, value: stats.articles, label: P.stats.articles },
    { icon: <MessageSquare className="size-4" />, value: stats.comments, label: P.stats.comments },
    { icon: <Heart className="size-4" />, value: stats.reactions, label: P.stats.reactions },
    { icon: <ClipboardCheck className="size-4" />, value: stats.exams, label: P.stats.exams },
    { icon: <GraduationCap className="size-4" />, value: stats.courses, label: P.stats.courses },
    { icon: <Award className="size-4" />, value: stats.certificates, label: P.stats.certificates },
    { icon: <Eye className="size-4" />, value: stats.views, label: P.stats.views },
    { icon: <Flame className="size-4" />, value: streak, label: P.stats.streak },
  ];
  // Points lead the stats (eight cards stay: the views card makes way on the profile).
  statCards.splice(6, 1, { icon: <Trophy className="size-4" />, value: points?.total ?? 0, label: t.points.nav });

  return (
    <>
      {p.username && <JsonLd data={profileLd({ url: profileHref(locale, p), name: p.name, username: p.username, bio: p.bio, image: p.image, joined: p.createdAt })} />}
      <PageHero
        title={p.name}
        titleAfter={p.emailVerified ? <VerifiedBadge label={P.badges.verified} className="ml-2 size-[0.8em] -translate-y-[0.08em]" /> : null}
        crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: P.members }, { label: p.name }]}
        eyebrow={<UserAvatar name={p.name} image={p.image} className="size-24 text-3xl ring-4 ring-background shadow-soft sm:size-28" />}
      >
        {/* LinkedIn-style headline: what they study and where, under the name. */}
        {headline && <p className="mt-1.5 text-[1.02rem] font-medium text-foreground/85">{headline}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          {p.username && <span className="font-semibold text-foreground/85">@{p.username}</span>}
          {p.username && <span aria-hidden>·</span>}
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" /> {P.joined} {formatDate(p.createdAt, locale)}
          </span>
        </p>
        <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
          <span>
            <b className="font-semibold text-foreground">{formatNumber(follows.followers, locale)}</b> {t.people.followers}
          </span>
          <span>
            <b className="font-semibold text-foreground">{formatNumber(follows.following, locale)}</b> {t.people.followingCount}
          </span>
        </p>
        {/* The actions under the introduction, as on profile pages people know (follow first). */}
        {!self && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <FollowPerson userId={p.id} locale={locale} loginHref={loginHref} labels={t.people} />
            {dm && (dm.ok || dm.conversationId) && <MessageButton to={p.id} locale={locale} L={t.messages} signedIn compact />}
            <ProfileActions userId={p.id} name={p.name} labels={{ share: P.share, report: P.report, copied: P.copied }} canReport={!staff} signedIn={!!viewer} />
          </div>
        )}
        {badges.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {badges.map((b) => (
              <li key={b.label} className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold", b.tone)}>
                {b.icon} {b.label}
              </li>
            ))}
          </ul>
        )}
        <p className={cn("mt-4 max-w-2xl whitespace-pre-line text-[1.02rem] leading-relaxed", !p.bio && "text-muted-foreground")}>{p.bio || P.noBio}</p>
        {facts.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {facts.map((f) => (
              <li key={f.label} className="inline-flex items-center gap-1.5" title={f.label}>
                {f.icon} <span className="text-foreground/85">{f.value}</span>
              </li>
            ))}
          </ul>
        )}
        {self && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <ProfileActions userId={p.id} name={p.name} labels={{ share: P.share, report: P.report, copied: P.copied }} canReport={false} signedIn={!!viewer} />
          </div>
        )}
        {self && (
          <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-3 text-sm shadow-soft">
            <Sparkles className="size-4 shrink-0" /> <span className="flex-1">{P.you}</span>
            <Link href={href(locale, "/account")} className="font-semibold underline underline-offset-4">
              {P.edit}
            </Link>
          </p>
        )}
      </PageHero>

      <div className="feed-canvas mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-6">
        {/* The numbers in one compact card (four across, even on phones) instead of eight big tiles. */}
        <section aria-label={t.dashboard.home.glance} className="rounded-3xl border border-border bg-card p-2 shadow-soft">
          <dl className="grid grid-cols-4 gap-1 lg:grid-cols-8">
            {statCards.map((s, i) => (
              <div key={s.label} className="flex flex-col items-center gap-1 rounded-2xl px-1 py-3 text-center">
                <span className={cn("grid size-9 place-items-center rounded-xl", STAT_TINTS[i % STAT_TINTS.length])}>{s.icon}</span>
                <dt className="order-last line-clamp-2 text-[11px] leading-tight text-muted-foreground sm:text-xs">{s.label}</dt>
                <dd className="text-lg font-bold tabular-nums leading-none">{n(s.value)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <aside className="order-2 flex min-w-0 flex-col gap-6 lg:order-1">
            <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl">{P.activity}</h2>
                  <p className="text-sm text-muted-foreground">{P.activityText}</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  <b className="text-foreground">{n(activeDays)}</b> {P.activeDays}
                </p>
              </div>
              <Heatmap activity={activity} now={now} labels={{ less: P.less, more: P.more }} locale={locale} />
            </section>

            <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-xl">{P.writesAbout}</h2>
              {topics.length ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {topics.map((s) => (
                    <li key={s.slug}>
                      <Link href={href(locale, `/${s.slug}`)} className="inline-flex h-9 items-center gap-2 rounded-full border border-border px-3.5 text-sm font-medium">
                        {locale === "bn" ? s.nameBn : s.nameEn} <span className="text-muted-foreground">{n(s.n)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">{P.noArticles}</p>
              )}
            </section>
            <section>
              <h2 className="mb-3 text-xl">{P.certificates}</h2>
              {certs.length ? (
                <ul className="flex flex-col gap-3">
                  {certs.map((c) => (
                    <li key={c.serial}>
                      <Link href={href(locale, `/certificates/${c.serial}`)} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft hover:shadow-hover transition">
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-warning">
                          <Award className="size-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{c.courseTitle}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(c.issuedAt, locale)} · #{c.serial}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>{P.noCerts}</Empty>
              )}
            </section>
            <section>
              <h2 className="mb-3 text-xl">{P.recentComments}</h2>
              {comments.length ? (
                <ul className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-card shadow-soft">
                  {comments.map((c) => (
                    <li key={c.id}>
                      <Link href={href(locale, `/${c.section}/${c.category ?? "general"}/${c.slug}#comment-${c.id}`)} className="block px-5 py-4 transition hover:bg-muted/50">
                        <p className="line-clamp-3 text-[0.95rem] leading-relaxed">{c.body}</p>
                        <p className="mt-1.5 truncate text-xs text-muted-foreground">
                          {formatDate(c.created_at, locale)} · {P.on} <span className="font-medium text-foreground/80">{c.title}</span>
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>{P.noComments}</Empty>
              )}
            </section>
          </aside>

          {/* Phones: their posts come right after the introduction; activity, topics and certificates follow. */}
          <section className="order-1 flex min-w-0 flex-col gap-8 lg:order-2">
            {/* Their own posts and group posts first (the feed's cards); blog posts if they write for the blog. */}
            <div>
              <h2 className="mb-4 text-2xl">{t.feed.posts}</h2>
              {posts.length ? (
                <div className="flex flex-col gap-3">
                  {posts.map((x) => (
                    <ThreadCard key={x.id} t={x} locale={locale} L={threadCardLabels(t)} community={t.community} />
                  ))}
                </div>
              ) : (
                <Empty>{self ? t.feed.noPostsSelf : t.feed.noPosts}</Empty>
              )}
            </div>
            {articles.length > 0 && (
              <div>
                <h2 className="mb-4 text-2xl">{P.latestArticles}</h2>
                <BlogFeed stateKey={`profile-${p.id}-${locale}`} author={p.id} locale={locale} initial={articles.slice(0, 10).map((a) => toFeedPost(a, locale))} initialMore={articles.length > 10} topics={[]} {...feedLabels(t)} loginHref={loginHref} signupHref={href(locale, "/signup")} />
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-3xl bg-card px-5 py-8 text-center text-sm text-muted-foreground shadow-soft">{children}</p>;
}

/** 12 weeks × 7 days, newest on the right; darker = more activity that day. */
function Heatmap({ activity, now, labels, locale }: { activity: Record<string, number>; now: number; labels: { less: string; more: string }; locale: Locale }) {
  const today = new Date(now + 6 * 3_600_000); // Dhaka
  const dow = today.getUTCDay(); // 0 = Sunday
  const weeks = 12;
  const start = new Date(today.getTime() - ((weeks - 1) * 7 + dow) * 86_400_000);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(start.getTime() + i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    return { key, n: activity[key] ?? 0, future: d > today };
  });
  const level = (v: number) => (v === 0 ? 0 : v < 2 ? 1 : v < 4 ? 2 : v < 7 ? 3 : 4);
  const tone = ["bg-muted", "bg-foreground/20", "bg-foreground/40", "bg-foreground/65", "bg-foreground"];
  return (
    <div className="mt-5">
      <div className="grid grid-flow-col grid-rows-7 gap-1 sm:gap-1.5" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
        {cells.map((c) => (
          <span
            key={c.key}
            title={`${formatDate(c.key, locale)}: ${formatNumber(c.n, locale)}`}
            className={cn("aspect-square rounded-[4px]", c.future ? "bg-transparent" : tone[level(c.n)])}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
        {labels.less}
        {tone.map((x) => (
          <span key={x} className={cn("size-3 rounded-[3px]", x)} />
        ))}
        {labels.more}
      </div>
    </div>
  );
}

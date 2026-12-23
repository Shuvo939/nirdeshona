import type { Metadata } from "next";
import { Award, BadgeCheck, BriefcaseBusiness, Camera, Building2, ExternalLink, HandHeart, Users, CalendarDays, ClipboardCheck, Eye, Flame, GraduationCap, Heart, MapPin, Medal, MessageSquare, PenLine, Sparkles, Trophy } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { ReactNode } from "react";

import { BlogFeed } from "@/components/blog/feed";
import { ThreadCard } from "@/components/feed/thread-card";
import { threadCardLabels } from "@/lib/feed/labels";
import { memberPosts } from "@/lib/feed/mixed";
import { feedLabels } from "@/components/blog/feed-labels";
import { MessageButton } from "@/components/messages/message-ui";
import { FollowerCount, FollowPerson } from "@/components/people/follow-person";
import { followCounts, suggestPeople } from "@/lib/people/follows";
import { listExperiences } from "@/lib/profile/experience";
import { periodLabel } from "@/lib/profile/experience-time";
import { ProfileMore } from "@/components/profile/profile-more";
import { ProfileTabs, ShowMore } from "@/components/profile/profile-tabs";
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
import { publicUrl } from "@/lib/storage/url";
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

  const viewerFollows = !self;
  const [people, experiences] = await Promise.all([suggestPeople(p.id, viewer?.id ?? null, 5).catch(() => []), listExperiences(p.id).catch(() => [])]);
  const X = P.experience;
  const cover = publicUrl(p.coverKey);
  const kindIcon = { job: BriefcaseBusiness, tutoring: GraduationCap, volunteer: HandHeart, internship: Building2, leadership: Users, other: Sparkles } as const;
  const editHref = href(locale, "/account");
  // LinkedIn-like page: white sections on the grey canvas, edge to edge on phones, cards from sm up.
  const sec = "bg-card px-4 py-5 sm:rounded-2xl sm:border sm:border-border sm:px-6 sm:shadow-soft";
  const h2 = "text-xl font-bold";
  const tile = "grid size-12 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground";

  const postItems = posts.map((x) => <ThreadCard key={x.id} t={x} locale={locale} L={threadCardLabels(t)} community={t.community} noFollow />);
  const commentItems = comments.map((c) => (
    <Link key={c.id} href={href(locale, `/${c.section}/${c.category ?? "general"}/${c.slug}#comment-${c.id}`)} className="block border-b border-border py-3 last:border-b-0 hover:bg-muted/40">
      <p className="line-clamp-3 text-[0.95rem] leading-relaxed">{c.body}</p>
      <p className="mt-1.5 truncate text-xs text-muted-foreground">
        {formatDate(c.created_at, locale)} · {P.on} <span className="font-medium text-foreground/80">{c.title}</span>
      </p>
    </Link>
  ));

  return (
    <>
      {p.username && <JsonLd data={profileLd({ url: profileHref(locale, p), name: p.name, username: p.username, bio: p.bio, image: p.image, joined: p.createdAt })} />}
      <div className={cn("mx-auto grid gap-2 pb-6 sm:gap-4 sm:px-4 sm:pt-4", people.length ? "max-w-6xl lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start" : "max-w-3xl")}>
        <div className="flex min-w-0 flex-col gap-2 sm:gap-4">
          {/* ── Introduction: cover, photo, name, headline, place, followers, actions. */}
          {/* No overflow-hidden here: the ⋯ menu must be able to open past the card. */}
          <section className="bg-card sm:rounded-2xl sm:border sm:border-border sm:shadow-soft">
            {/* A quiet cover, like the default one on profile sites: two soft shapes on a grey-blue wash. */}
            <div className="relative">
            <div aria-hidden className="relative h-24 overflow-hidden bg-[color-mix(in_oklab,var(--foreground)_12%,var(--card))] sm:h-36 sm:rounded-t-2xl">
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt="" className="size-full object-cover" />
              ) : (
                <>
                  <span className="absolute -left-16 -top-24 size-72 rounded-full bg-[color-mix(in_oklab,var(--foreground)_7%,var(--card))]" />
                  <span className="absolute right-0 top-0 h-full w-1/3 bg-[color-mix(in_oklab,var(--foreground)_5%,var(--card))]" />
                </>
              )}
            </div>
            {self && (
              <Link href={`${editHref}#cover`} aria-label={P.cover.edit} title={P.cover.edit} className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-card/90 shadow-soft hover:bg-card">
                <Camera className="size-4" />
              </Link>
            )}
            </div>
            <div className="px-4 pb-5 sm:px-6">
              <div className="relative z-10 -mt-12 flex items-end justify-between sm:-mt-16">
                <UserAvatar name={p.name} image={p.image} className="size-24 text-3xl ring-4 ring-card sm:size-32 sm:text-4xl" />
              </div>
              <h1 className="mt-3 flex flex-wrap items-center text-[1.6rem] font-bold leading-tight sm:text-3xl">
                {p.name}
                {p.emailVerified && <VerifiedBadge label={P.badges.verified} className="ml-2 size-[0.7em]" />}
              </h1>
              {headline && <p className="mt-1 text-[1.05rem] leading-snug text-foreground/90">{headline}</p>}
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                {p.district && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" /> {p.district}
                  </span>
                )}
                {p.district && <span aria-hidden>·</span>}
                {p.username && <span>@{p.username}</span>}
                {p.username && <span aria-hidden>·</span>}
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3.5" /> {P.joined} {formatDate(p.createdAt, locale)}
                </span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                <FollowerCount userId={p.id} initial={follows.followers} locale={locale} label={t.people.followers} /> · <b className="font-semibold text-foreground">{n(follows.following)}</b> {t.people.followingCount}
              </p>
              {viewerFollows ? (
                <div className="mt-4 grid grid-cols-[1fr_1fr_auto] gap-2">
                  <FollowPerson block userId={p.id} locale={locale} loginHref={loginHref} labels={t.people} />
                  {dm && (dm.ok || dm.conversationId) ? <MessageButton to={p.id} locale={locale} L={t.messages} signedIn className="w-full border-foreground/70" /> : <span />}
                  <ProfileMore userId={p.id} name={p.name} labels={{ more: P.moreActions, share: P.share, report: P.report, copied: P.copied }} canReport={!staff} signedIn={!!viewer} />
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                  <Link href={editHref} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90">
                    <PenLine className="size-4" /> {P.edit}
                  </Link>
                  <ProfileMore userId={p.id} name={p.name} labels={{ more: P.moreActions, share: P.share, report: P.report, copied: P.copied }} canReport={false} signedIn={!!viewer} />
                </div>
              )}
              {self && <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Sparkles className="size-3.5" /> {P.you}</p>}
            </div>
          </section>

          {/* ── About. */}
          {(p.bio || self) && (
            <section className={sec}>
              <h2 className={h2}>{P.about}</h2>
              {p.bio ? (
                <p className="mt-3 whitespace-pre-line text-[1.02rem] leading-relaxed">{p.bio}</p>
              ) : (
                <Link href={editHref} className="mt-3 inline-flex h-10 items-center rounded-full border border-foreground/70 px-4 text-sm font-semibold hover:bg-muted">
                  + {P.addAbout}
                </Link>
              )}
            </section>
          )}

          {/* ── Experience (LinkedIn-style): current ones first, with how long. */}
          {(experiences.length > 0 || self) && (
            <section className={sec}>
              <h2 className={h2}>{X.title}</h2>
              {experiences.length ? (
                <div className="mt-2">
                  <ShowMore
                    n={3}
                    more={P.showAll}
                    less={P.showLess}
                    items={experiences.map((x) => {
                      const Ico = kindIcon[x.kind];
                      return (
                        <div key={x.id} className="flex gap-3 border-b border-border py-4 last:border-b-0">
                          <span className={tile}>
                            <Ico className="size-6" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[1.05rem] font-semibold leading-snug">{x.title}</p>
                              {!x.endsOn && <span className="shrink-0 rounded-md bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">{X.present}</span>}
                            </div>
                            <p className="text-[0.95rem] text-foreground/85">
                              {x.org} · {X.kinds[x.kind]}
                            </p>
                            <p className="text-sm text-muted-foreground">{periodLabel(x.startsOn, x.endsOn, locale, X)}</p>
                            {x.location && <p className="text-sm text-muted-foreground">{x.location}</p>}
                            {x.description && <p className="mt-2 line-clamp-4 whitespace-pre-line text-[0.95rem] leading-relaxed">{x.description}</p>}
                          </div>
                        </div>
                      );
                    })}
                  />
                </div>
              ) : (
                <Link href={`${editHref}#experience`} className="mt-3 inline-flex h-10 items-center rounded-full border border-foreground/70 px-4 text-sm font-semibold hover:bg-muted">
                  + {X.add}
                </Link>
              )}
            </section>
          )}

          {/* ── Activity: followers and the posts / writing / comments tabs. */}
          <section className={sec}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className={h2}>{P.activity}</h2>
                <FollowerCount userId={p.id} initial={follows.followers} locale={locale} label={t.people.followers} />
              </div>
              {viewerFollows && <FollowPerson variant="outline" userId={p.id} locale={locale} loginHref={loginHref} labels={t.people} />}
            </div>
            <div className="mt-4">
              <ProfileTabs
                tabs={[
                  {
                    key: "posts",
                    label: P.tabPosts,
                    count: posts.length,
                    // A few here; "See all posts" opens the endless timeline (/u/<name>/posts).
                    body: posts.length ? (
                      <div className="-mx-4 flex flex-col gap-2 sm:mx-0 sm:gap-3">
                        {postItems.slice(0, 3)}
                        {posts.length > 3 && (
                          <Link href={`${profileHref(locale, p)}/posts`} className="mx-4 inline-flex h-10 items-center justify-center rounded-xl bg-muted text-sm font-semibold hover:bg-foreground/10 sm:mx-0">
                            {P.allPosts}
                          </Link>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">{self ? t.feed.noPostsSelf : t.feed.noPosts}</p>
                    ),
                  },
                  { key: "articles", label: P.tabArticles, count: articles.length, body: <BlogFeed stateKey={`profile-${p.id}-${locale}`} author={p.id} locale={locale} initial={articles.slice(0, 10).map((a) => toFeedPost(a, locale))} initialMore={articles.length > 10} topics={[]} {...feedLabels(t)} loginHref={loginHref} signupHref={href(locale, "/signup")} /> },
                  { key: "comments", label: P.tabComments, count: comments.length, body: <div><ShowMore items={commentItems} n={3} more={P.showAll} less={P.showLess} /></div> },
                ]}
              />
            </div>
          </section>

          {/* ── Numbers. */}
          <section className={sec}>
            <h2 className={h2}>{P.glance}</h2>
            <dl className="mt-3 grid grid-cols-4 gap-y-4">
              {statCards.map((s, i) => (
                <div key={s.label} className="flex flex-col items-center gap-1 text-center">
                  <span className={cn("grid size-9 place-items-center rounded-xl", STAT_TINTS[i % STAT_TINTS.length])}>{s.icon}</span>
                  <dt className="order-last line-clamp-2 px-0.5 text-[11px] leading-tight text-muted-foreground sm:text-xs">{s.label}</dt>
                  <dd className="text-lg font-bold tabular-nums leading-none">{n(s.value)}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* ── Education. */}
          {(p.institution || levelName || self) && (
            <section className={sec}>
              <h2 className={h2}>{P.education}</h2>
              {p.institution || levelName ? (
                <div className="mt-4 flex gap-3">
                  <span className={tile}>
                    <GraduationCap className="size-6" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[1.05rem] font-semibold leading-snug">{p.institution || levelName}</p>
                    {p.institution && levelName && <p className="text-[0.95rem] text-foreground/85">{levelName}</p>}
                    {p.district && <p className="text-sm text-muted-foreground">{p.district}</p>}
                  </div>
                </div>
              ) : (
                <Link href={editHref} className="mt-3 inline-flex h-10 items-center rounded-full border border-foreground/70 px-4 text-sm font-semibold hover:bg-muted">
                  + {P.addEducation}
                </Link>
              )}
            </section>
          )}

          {/* ── Certificates. */}
          {certs.length > 0 && (
            <section className={sec}>
              <h2 className={h2}>
                {P.certificates} <span className="font-normal text-muted-foreground">({n(certs.length)})</span>
              </h2>
              <div className="mt-2">
                <ShowMore
                  n={2}
                  more={P.showAll}
                  less={P.showLess}
                  items={certs.map((c) => (
                    <div key={c.serial} className="flex gap-3 border-b border-border py-4 last:border-b-0">
                      <span className={cn(tile, "bg-accent-soft text-warning")}>
                        <Award className="size-6" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[1.05rem] font-semibold leading-snug">{c.courseTitle}</p>
                        <p className="text-[0.95rem] text-foreground/85">{t.brand}</p>
                        <p className="text-sm text-muted-foreground">
                          {P.issuedOn} {formatDate(c.issuedAt, locale)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {P.certId} {c.serial}
                        </p>
                        <Link href={href(locale, `/certificates/${c.serial}`)} className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full border border-foreground/70 px-4 text-sm font-semibold hover:bg-muted">
                          {P.viewCert} <ExternalLink className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                />
              </div>
            </section>
          )}

          {/* ── Achievements and badges (LinkedIn's skills list). */}
          {badges.length > 0 && (
            <section className={sec}>
              <h2 className={h2}>
                {P.achievements} <span className="font-normal text-muted-foreground">({n(badges.length)})</span>
              </h2>
              <ul className="mt-2">
                {badges.map((b) => (
                  <li key={b.label} className="flex items-center gap-3 border-b border-border py-3 text-[1.02rem] font-semibold last:border-b-0">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">{b.icon}</span> {b.label}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* ── Topics written about, and the activity calendar. */}
          {topics.length > 0 && (
            <section className={sec}>
              <h2 className={h2}>{P.writesAbout}</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {topics.map((s) => (
                  <li key={s.slug}>
                    <Link href={href(locale, `/${s.slug}`)} className="inline-flex h-9 items-center gap-2 rounded-full border border-border px-3.5 text-sm font-medium hover:bg-muted">
                      {locale === "bn" ? s.nameBn : s.nameEn} <span className="text-muted-foreground">{n(s.n)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className={sec}>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className={h2}>{P.activeDays}</h2>
                <p className="text-sm text-muted-foreground">{P.activityText}</p>
              </div>
              <p className="text-sm text-muted-foreground">
                <b className="text-foreground">{n(activeDays)}</b> {P.activeDays}
              </p>
            </div>
            <Heatmap activity={activity} now={now} labels={{ less: P.less, more: P.more }} locale={locale} />
          </section>
        </div>

        {/* ── More people (right rail on computers, the end of the page on phones). */}
        {people.length > 0 && (
          <aside className={cn(sec, "lg:sticky lg:top-24")}>
            <h2 className="text-lg font-bold">{P.morePeople}</h2>
            <p className="text-sm text-muted-foreground">{P.morePeopleText}</p>
            <ul className="mt-2">
              {people.map((m) => {
                const line = [locale === "bn" ? m.levelBn : m.levelEn, m.institution].filter(Boolean).join(" · ");
                const to = profileHref(locale, m);
                return (
                  <li key={m.id} className="flex gap-3 border-b border-border py-3 last:border-b-0">
                    <Link href={to} className="shrink-0">
                      <UserAvatar name={m.name} image={m.image} className="size-12 text-base" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={to} className="block truncate font-semibold hover:underline">
                        {m.name}
                      </Link>
                      {line && <p className="line-clamp-2 text-sm text-muted-foreground">{line}</p>}
                      <FollowPerson className="mt-2" variant="outline" userId={m.id} locale={locale} loginHref={loginHref} labels={t.people} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}
      </div>
    </>
  );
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

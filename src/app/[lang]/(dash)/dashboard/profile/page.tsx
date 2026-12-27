import type { Metadata } from "next";
import { ArrowUpRight, Sparkles, BriefcaseBusiness, Building2, CalendarDays, CircleCheck, GraduationCap, MapPin, Pencil, Plus, Settings } from "@/components/icons";
import { notFound } from "next/navigation";

import { NoFooter } from "@/components/layout/no-footer";
import { AvatarMenu, CoverMenu } from "@/components/profile/photo-menu";
import { FollowPerson } from "@/components/people/follow-person";
import { JoinedCard } from "@/components/profile/joined-card";
import { PostStream } from "@/components/profile/post-stream";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { CommunityComposer } from "@/components/social/composer";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { threadCardLabels } from "@/lib/feed/labels";
import { memberPosts } from "@/lib/feed/mixed";
import { formatDate, formatNumber, isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getReadingTopics } from "@/lib/content/queries";
import { followList } from "@/lib/people/follows";
import { periodLabel } from "@/lib/profile/experience-time";
import { profileHref } from "@/lib/profile/link";
import { myProfileOverview } from "@/lib/profile/mine";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/**
 * The member's own profile, Facebook style: cover and photo (with camera buttons), name, bio,
 * followers / following / posts, edit and public-view buttons, what's still missing, a composer, and
 * tabs for posts, about, followers and following. Settings (account, security, data) stay on /account.
 */
export default async function MyProfilePage({ params, searchParams }: PageProps<"/[lang]/dashboard/profile">) {
  const { lang } = await params;
  const tab = String((await searchParams).tab ?? "");
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/profile`);
  const t = getDict(lang);
  const P = t.people;
  const nf = (x: number) => formatNumber(x, lang);
  const viewer = { id: user.id, staff: roleAtLeast(user.role, "teacher") };
  const [o, posts, followers, following, topics] = await Promise.all([
    myProfileOverview(user.id),
    memberPosts(user.id, viewer, lang, 20).catch(() => []),
    followList(user.id, "followers").catch(() => []),
    followList(user.id, "following").catch(() => []),
    getReadingTopics().catch(() => []),
  ]);
  const profile = o.profile;
  const avatar = publicUrl(profile?.avatarKey) ?? o.me?.image ?? user.image;
  const cover = publicUrl(profile?.coverKey);
  const publicLink = profileHref(lang, { id: user.id, username: o.me?.username });
  const settings = href(lang, "/account");
  const edit = href(lang, "/dashboard/profile/edit");
  const missing = (
    [
      [!avatar, P.addPhoto, "#profile"],
      [!o.me?.username, P.addUsername, "#profile"],
      [!profile?.bio, P.addBio, "#profile"],
      [!profile?.institution, P.addInstitution, "#profile"],
      [!profile?.district, P.addDistrict, "#profile"],
      [!cover, P.addCover, "#cover"],
      [o.experiences.length === 0, P.addExperience, "#experience"],
    ] as [boolean, string, string][]
  ).filter(([m]) => m);
  const complete = Math.round(((7 - missing.length) / 7) * 100);

  const sec = "bg-card px-4 py-5 sm:rounded-2xl sm:px-6 sm:shadow-soft";
  // Followers / following as cards: who they are, how many follow them, mutual, and quick actions.
  const people = (list: typeof followers, empty: string) =>
    list.length ? (
      <ul className="flex flex-col divide-y divide-border">
        {list.map((u) => {
          const to = profileHref(lang, u);
          const line = [lang === "bn" ? u.levelBn : u.levelEn, u.institution, u.district].filter(Boolean).join(" · ");
          return (
            <li key={u.id} className="flex items-center gap-3 py-3.5">
              <Link href={to} aria-label={u.name} className="shrink-0">
                <UserAvatar name={u.name} image={u.image} className="size-14 rounded-full text-base" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={to} className="block truncate text-[15px] font-semibold hover:underline">
                  {u.name}
                </Link>
                {line && <p className="truncate text-sm text-foreground/80">{line}</p>}
                <p className="truncate text-xs text-muted-foreground">
                  {u.username && <span>@{u.username} · </span>}
                  <b className="font-semibold text-foreground/80">{nf(u.followers)}</b> {P.followers}
                  {u.mutual && <span className="ml-1.5 rounded-full bg-muted px-2 py-0.5 font-semibold text-foreground/80">{P.mutual}</span>}
                </p>
                <div className="mt-2 flex gap-2">
                  <Link href={to} className="inline-flex h-8 items-center rounded-full bg-muted px-3.5 text-sm font-semibold hover:bg-foreground/10">
                    {P.view}
                  </Link>
                  <FollowPerson userId={u.id} locale={lang} loginHref={href(lang, "/login")} labels={t.people} variant="outline" />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    ) : (
      <p className="text-sm text-muted-foreground">{empty}</p>
    );

  // Interests (moved here from Settings): who I am, the topics I follow — each opens its section.
  const type = profile?.accountType as keyof typeof t.onboarding.types | null | undefined;
  const interestLink = (slug: string) =>
    slug === "exams" ? { to: "/exams", name: t.onboarding.exams } : slug === "courses" ? { to: "/courses", name: t.onboarding.courses } : (() => {
      const x = topics.find((s) => s.slug === slug);
      return { to: `/${slug}`, name: x ? pick(x, "name", lang) : slug };
    })();
  const interestsEdit = `/${lang}/welcome?edit&next=${encodeURIComponent(`/${lang}/dashboard/profile?tab=about`)}`;
  const interests = (
    <section className="flex flex-col gap-3 border-b border-border pb-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-bold">
            <Sparkles className="size-4" /> {P.interests}
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{(profile?.interests ?? []).length ? P.interestsText : P.interestsEmpty}</p>
        </div>
        <Link href={interestsEdit} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3.5 text-sm font-semibold hover:bg-foreground/10">
          <Pencil className="size-3.5" /> {(profile?.interests ?? []).length ? P.interestsEdit : P.interestsAdd}
        </Link>
      </div>
      {type && (
        <p className="text-sm">
          <span className="text-muted-foreground">{P.iAm}:</span> <b className="font-semibold">{t.onboarding.types[type].label}</b>
        </p>
      )}
      {(profile?.interests ?? []).length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {(profile?.interests ?? []).map((slug) => {
            const x = interestLink(slug);
            return (
              <li key={slug}>
                <Link href={href(lang, x.to)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-semibold transition hover:bg-muted">
                  {x.name} <ArrowUpRight className="size-3.5 text-muted-foreground" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  const about = (
    <div className="flex flex-col gap-3 text-[15px]">
      {interests}
      {profile?.bio && <p className="leading-relaxed">{profile.bio}</p>}
      {profile?.institution && (
        <p className="flex items-center gap-2.5">
          <Building2 className="size-5 shrink-0 text-muted-foreground" /> {profile.institution}
        </p>
      )}
      {profile?.district && (
        <p className="flex items-center gap-2.5">
          <MapPin className="size-5 shrink-0 text-muted-foreground" /> {profile.district}
        </p>
      )}
      {o.me?.createdAt && (
        <p className="flex items-center gap-2.5">
          <CalendarDays className="size-5 shrink-0 text-muted-foreground" /> {P.joined.replace("{date}", formatDate(o.me.createdAt, lang))}
        </p>
      )}
      {o.experiences.length > 0 && (
        <ul className="mt-1 flex flex-col gap-3 border-t border-border pt-3">
          {o.experiences.map((e) => (
            <li key={e.id} className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                {e.kind === "tutoring" ? <GraduationCap className="size-5" /> : <BriefcaseBusiness className="size-5" />}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold">{e.title}</span>
                {e.org && <span className="block text-sm">{e.org}</span>}
                <span className="block text-xs text-muted-foreground">{periodLabel(e.startsOn, e.endsOn, lang, t.profile.experience)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <Link href={edit} className="mt-1 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <Pencil className="size-4" /> {P.editProfile}
      </Link>
    </div>
  );

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-2 sm:gap-4 sm:px-4 sm:pb-8 sm:pt-4">
      <h1 className="sr-only">{t.dashboard.nav.profile}</h1>
      {/* ── Cover, photo, name, numbers, actions. */}
      <section className="overflow-hidden bg-card sm:rounded-2xl sm:shadow-soft">
        <div className="nd-cover relative aspect-[3/1] max-h-64 w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cover && <img src={cover} alt="" className="size-full object-cover" />}
          <div className="absolute right-3 top-3 z-20">
            <CoverMenu url={cover} locale={lang} L={t.profile.coverMenu} editor={t.imageEditor} />
          </div>
        </div>
        <div className="px-4 pb-5 sm:px-6">
          <div className="-mt-14 flex items-end gap-3 sm:-mt-16">
            <AvatarMenu url={avatar} locale={lang} L={t.profile.photo} editor={t.imageEditor} className="relative z-10">
              <UserAvatar name={user.name} image={avatar} className="size-28 rounded-full text-4xl ring-4 ring-card sm:size-36" />
            </AvatarMenu>
          </div>
          <div className="mt-3 flex items-start gap-2">
            <h2 className="min-w-0 flex-1 text-2xl font-bold leading-tight sm:text-[1.75rem]">{user.name}</h2>
            <Link href={edit} aria-label={P.editProfile} title={P.editProfile} className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-foreground/10 active:scale-95">
              <Pencil className="size-[18px]" />
            </Link>
          </div>
          {o.me?.username && <p className="text-sm text-muted-foreground">@{o.me.username}</p>}
          {profile?.bio && <p className="mt-1.5 line-clamp-3 text-[15px] leading-relaxed text-foreground/85">{profile.bio}</p>}
          <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
            <span>
              <b>{nf(o.follows.followers)}</b> <span className="text-muted-foreground">{P.followers}</span>
            </span>
            <span>
              <b>{nf(o.follows.following)}</b> <span className="text-muted-foreground">{P.followingCount}</span>
            </span>
            <span>
              <b>{nf(o.posts)}</b> <span className="text-muted-foreground">{P.posts}</span>
            </span>
          </p>
          <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
            <Link href={publicLink} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-muted px-3 text-sm font-semibold hover:bg-foreground/10">
              <ArrowUpRight className="size-4" /> <span className="truncate">{P.viewPublic}</span>
            </Link>
            <Link href={settings} aria-label={P.settings} title={P.settings} className="grid size-10 place-items-center rounded-xl bg-muted hover:bg-foreground/10">
              <Settings className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── What's still missing (hidden once the profile is complete). */}
      {missing.length > 0 && (
        <section className={sec}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">{P.completeness.replace("{n}", nf(complete))}</h2>
            <CircleCheck className="size-5 text-muted-foreground" />
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-foreground/10">
            <div className="h-full rounded-full bg-foreground" style={{ width: `${complete}%` }} />
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{P.missing}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {missing.map(([, label, at]) => (
              <Link key={label} href={`${edit}${at}`} className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-sm font-semibold hover:bg-muted">
                <Plus className="size-3.5" /> {label}
              </Link>
            ))}
          </div>
        </section>
      )}

      <NoFooter />
      {/* ── Write something (posts land on the profile and in the feed). */}
      <CommunityComposer locale={lang} />

      {/* ── Posts, about, followers, following. */}
      <section>
        <ProfileTabs
          feed
          param="tab"
          initial={tab}
          tabs={[
            {
              key: "posts",
              label: t.profile.tabPosts,
              count: o.posts,
              always: true,
              body: posts.length ? (
                // Post cards exactly as in the feed; more load as you scroll, ending with when you joined.
                <PostStream userId={user.id} initial={posts} locale={lang} L={threadCardLabels(t)} community={t.community} end={o.me?.createdAt ? <JoinedCard date={o.me.createdAt} locale={lang} title={t.profile.joinedHere} line={t.profile.joinedOn} /> : null} />
              ) : (
                <p className={`${sec} text-sm text-muted-foreground`}>{t.feed.noPostsSelf}</p>
              ),
            },
            { key: "about", label: P.about, count: 0, always: true, body: <div className={sec}>{about}</div> },
            { key: "followers", label: P.followersTab, count: o.follows.followers, always: true, body: <div className={sec}>{people(followers, P.noFollowers)}</div> },
            { key: "following", label: P.followingTab, count: o.follows.following, always: true, body: <div className={sec}>{people(following, P.noFollowing)}</div> },
          ]}
        />
      </section>
    </div>
  );
}

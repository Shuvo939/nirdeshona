import type { Metadata } from "next";
import { ScrollText } from "@/components/icons";
import { VisitMark } from "@/components/feed/visit-mark";
import { notFound } from "next/navigation";

import { GroupIcon } from "@/components/forum/group-icon";
import { AvatarMenu, CoverMenu } from "@/components/profile/photo-menu";
import { setGroupImage } from "@/app/actions/forum";
import { publicUrl } from "@/lib/storage/url";
import { GroupComposer, JoinButton } from "@/components/forum/group-parts";
import { ThreadCard } from "@/components/feed/thread-card";
import { postToCard } from "@/lib/forum/groups";
import { threadCardLabels } from "@/lib/feed/labels";
import { GroupsCard, MyGroupsRail } from "@/components/forum/my-groups-rail";
import { RulesCard } from "@/components/social/composer";
import { CommunityFrame } from "@/components/social/frame";
import Link from "@/components/ui/link";
import { Pagination } from "@/components/ui/pagination";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getGroup, groupPosts, type GroupSort } from "@/lib/forum/groups";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

const PAGE = 15;

async function load(lang: string, slug: string) {
  if (!isLocale(lang)) notFound();
  const user = await getSessionUser();
  const data = await getGroup(decodeURIComponent(slug), user?.id ?? null);
  if (!data) notFound();
  return { locale: lang as Locale, user, ...data };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/community/groups/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const { locale, group } = await load(lang, slug);
  return {
    title: locale === "en" ? group.nameEn : group.nameBn,
    description: (locale === "en" ? group.descriptionEn : group.descriptionBn) ?? undefined,
    alternates: { canonical: `/${lang}/community/groups/${group.slug}` },
  };
}

/** A group: header with join, pinned rules, the composer for members, posts. */
export default async function GroupPage({ params, searchParams }: PageProps<"/[lang]/community/groups/[slug]">) {
  const { lang, slug } = await params;
  const { locale, user, group, membership } = await load(lang, slug);
  const sp = await searchParams;
  const page = Math.max(1, Math.min(50, Number(Array.isArray(sp.page) ? sp.page[0] : sp.page) || 1));
  const rawSort = Array.isArray(sp.sort) ? sp.sort[0] : sp.sort;
  const sort: GroupSort = rawSort === "top" || rawSort === "active" ? rawSort : "new";
  const t = getDict(locale);
  const G = t.groups;
  const n = (v: number) => formatNumber(v, locale);
  const staff = !!user && roleAtLeast(user.role, "teacher");
  const viewer = user ? { id: user.id, staff } : null;
  const posts = await groupPosts(group.id, viewer, PAGE + 1, (page - 1) * PAGE, sort).catch(() => []);
  const base = href(locale, `/community/groups/${group.slug}`);
  const rules = ((locale === "en" ? group.rulesEn : group.rulesBn) ?? "").split("\n").filter(Boolean);
  const member = !!membership && !membership.banned;
  const canEdit = !!user && roleAtLeast(user.role, "admin");
  const cover = publicUrl(group.coverKey) ?? group.cover ?? null;
  const avatar = publicUrl(group.avatarKey);

  return (
    <CommunityFrame locale={locale} left={<MyGroupsRail locale={locale} current={group.slug} />} right={<><RulesCard locale={locale} /><GroupsCard locale={locale} current={group.slug} /></>}>
      <VisitMark topics={[group.slug]} />
      {/* Facebook-style group top: a 3:1 cover and the group's picture; admins change both right here. */}
      <header className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft max-sm:-mt-2 max-sm:border-x-0 max-sm:border-t-0">
        <div className="hero-pattern relative aspect-[3/1] max-h-64 w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cover && <img src={cover} alt="" className="absolute inset-0 size-full object-cover" />}
          {canEdit && (
            <div className="absolute right-3 top-3 z-20">
              <CoverMenu url={cover} locale={locale} L={{ ...t.profile.coverMenu, removeTitle: G.coverRemove }} editor={t.imageEditor} onSet={setGroupImage.bind(null, group.id, "cover")} />
            </div>
          )}
        </div>
        <div className="relative z-10 -mt-10 flex flex-col gap-3 p-4 pt-0 sm:-mt-12 sm:flex-row sm:items-end sm:p-5 sm:pt-0">
          {canEdit ? (
            <AvatarMenu url={avatar} locale={locale} L={{ ...t.profile.photo, removeTitle: G.photoRemove }} editor={t.imageEditor} onSet={setGroupImage.bind(null, group.id, "avatar")} round={false} className="w-fit">
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatar} alt="" className="size-20 rounded-2xl border-4 border-card bg-card object-cover sm:size-24" />
              ) : (
                <GroupIcon slug={group.slug} category={group.category} className="size-20 border-4 border-card bg-card sm:size-24" />
              )}
            </AvatarMenu>
          ) : avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt="" className="size-20 rounded-2xl border-4 border-card bg-card object-cover sm:size-24" />
          ) : (
            <GroupIcon slug={group.slug} category={group.category} className="size-20 border-4 border-card bg-card sm:size-24" />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold leading-snug sm:text-2xl">{locale === "en" ? group.nameEn : group.nameBn}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {[group.memberCount > 0 && `${n(group.memberCount)} ${G.members}`, group.postCount > 0 && `${n(group.postCount)} ${G.posts}`].filter(Boolean).join(" · ") || G.fresh}
            </p>
          </div>
          <JoinButton groupId={group.id} joined={member} locale={locale} G={G} className="sm:mb-1" />
        </div>
        {(locale === "en" ? group.descriptionEn : group.descriptionBn) && <p className="px-4 pb-4 text-[15px] text-muted-foreground sm:px-5">{locale === "en" ? group.descriptionEn : group.descriptionBn}</p>}
      </header>

      {rules.length > 0 && (
        <details className="group mt-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-soft">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
            <ScrollText className="size-4" /> {G.rules}
          </summary>
          <ul className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
            {rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-3">
        <GroupComposer groupId={group.id} groupName={locale === "en" ? group.nameEn : group.nameBn} member={member} locale={locale} G={G} />
      </div>

      {/* Sort the group's posts: newest, most reacted, or where the talk is now. */}
      <nav aria-label={G.posts} className="mt-3 flex gap-1 border-b border-border px-2">
        {(["new", "top", "active"] as const).map((k) => (
          <Link
            key={k}
            href={k === "new" ? base : `${base}?sort=${k}`}
            aria-current={sort === k ? "page" : undefined}
            className={cn("relative px-3 py-3 text-sm font-semibold transition", sort === k ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {G.sorts[k]}
            {sort === k && <span aria-hidden className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-foreground" />}
          </Link>
        ))}
      </nav>

      <div className="mt-3 flex flex-col gap-3">
        {posts.length === 0 && <p className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground shadow-soft">{G.empty}</p>}
        {posts.slice(0, PAGE).map((p) => (
          <ThreadCard key={p.id} t={postToCard(p, locale)} locale={locale} L={threadCardLabels(t)} community={t.community} showGroup={false} />
        ))}
        <Pagination
          page={page}
          pages={Math.min(50, posts.length > PAGE ? Math.max(page + 1, Math.ceil(group.postCount / PAGE)) : page)}
          locale={locale}
          hrefFor={(p) => `${base}?${sort !== "new" ? `sort=${sort}&` : ""}page=${p}`}
          className="mt-2"
        />
      </div>
    </CommunityFrame>
  );
}

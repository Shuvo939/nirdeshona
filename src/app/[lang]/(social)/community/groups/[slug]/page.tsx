import type { Metadata } from "next";
import { ScrollText } from "lucide-react";
import { notFound } from "next/navigation";

import { GroupIcon } from "@/components/forum/group-icon";
import { GroupComposer, JoinButton, PostCard } from "@/components/forum/group-parts";
import { MyGroupsRail } from "@/components/forum/my-groups-rail";
import { RulesCard } from "@/components/social/composer";
import { CommunityFrame } from "@/components/social/frame";
import Link from "@/components/ui/link";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getGroup, groupPosts } from "@/lib/forum/groups";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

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
  const t = getDict(locale);
  const G = t.groups;
  const n = (v: number) => formatNumber(v, locale);
  const staff = !!user && roleAtLeast(user.role, "teacher");
  const viewer = user ? { id: user.id, staff } : null;
  const posts = await groupPosts(group.id, viewer, PAGE + 1, (page - 1) * PAGE).catch(() => []);
  const base = href(locale, `/community/groups/${group.slug}`);
  const loginHref = `${href(locale, "/login")}?next=${encodeURIComponent(base)}`;
  const rules = ((locale === "en" ? group.rulesEn : group.rulesBn) ?? "").split("\n").filter(Boolean);
  const member = !!membership && !membership.banned;

  return (
    <CommunityFrame locale={locale} left={<MyGroupsRail locale={locale} />} right={<RulesCard locale={locale} />}>
      <header className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="hero-pattern h-24 sm:h-32" />
        <div className="-mt-10 flex flex-col gap-3 p-4 pt-0 sm:-mt-12 sm:flex-row sm:items-end sm:p-5 sm:pt-0">
          <GroupIcon slug={group.slug} category={group.category} className="size-20 border-4 border-card bg-card sm:size-24" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold leading-snug sm:text-2xl">{locale === "en" ? group.nameEn : group.nameBn}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {n(group.memberCount)} {G.members} · {n(group.postCount)} {G.posts}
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
        <GroupComposer groupId={group.id} member={member} locale={locale} G={G} />
      </div>

      <div className="mt-3 flex flex-col gap-3">
        {posts.length === 0 && <p className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground shadow-soft">{G.empty}</p>}
        {posts.slice(0, PAGE).map((p) => (
          <PostCard
            key={p.id}
            p={p}
            locale={locale}
            G={G}
            Q={t.qa}
            community={t.community}
            staff={staff}
            postHref={href(locale, `/community/groups/${group.slug}/posts/${p.id}`)}
            groupHref={base}
            loginHref={loginHref}
          />
        ))}
        {posts.length > PAGE && (
          <Link href={`${base}?page=${page + 1}`} className="mx-auto inline-flex h-11 items-center rounded-full border border-border bg-card px-6 text-sm font-semibold shadow-soft">
            {G.more}
          </Link>
        )}
      </div>
    </CommunityFrame>
  );
}

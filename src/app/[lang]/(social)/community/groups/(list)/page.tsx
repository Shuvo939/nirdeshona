import type { Metadata } from "next";
import { UsersRound } from "@/components/icons";
import { notFound } from "next/navigation";

import { GroupIcon } from "@/components/forum/group-icon";
import { JoinButton } from "@/components/forum/group-parts";
import { GroupTabs } from "@/components/forum/group-tabs";
import { GroupsCard, MyGroupsRail } from "@/components/forum/my-groups-rail";
import { RulesCard } from "@/components/social/composer";
import { CommunityFrame } from "@/components/social/frame";
import { ScopeSearch } from "@/components/social/scope-search";
import Link from "@/components/ui/link";
import { getSessionUser } from "@/lib/auth/session";
import { GROUP_CATEGORIES, listGroups } from "@/lib/forum/groups";
import { personalGroups } from "@/lib/feed/learn";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { BlogHome } from "@/components/blog/blog-home";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { categoryCounts, getCategories, getSection } from "@/lib/content/queries";
import { publicUrl } from "@/lib/storage/url";

export async function generateMetadata({ params }: PageProps<"/[lang]/community/groups">): Promise<Metadata> {
  const { lang } = await params;
  const G = getDict(isLocale(lang) ? lang : "bn").groups;
  return { title: G.title, description: G.text, alternates: { canonical: `/${lang}/community/groups` } };
}

/** Every group, by level (SSC, HSC, admission, jobs, general), with join buttons. */
export default async function GroupsPage({ params, searchParams }: PageProps<"/[lang]/community/groups">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await getSessionUser();
  const G = getDict(lang).groups;
  const n = (v: number) => formatNumber(v, lang);
  // In this member's own order: joined first, then what fits their level, stream and reading (lib/feed/learn.ts).
  const firstAt = (cat: string) => {
    const i = groups.findIndex((g) => !g.joined && g.category === cat);
    return i < 0 ? 999 : i;
  };
  const groups = await personalGroups(user?.id ?? null, await listGroups(user?.id ?? null).catch(() => []));
  // Both keep the member's own order, "your groups" too.
  const mine = groups.filter((g) => g.joined);
  const others = groups.filter((g) => !g.joined);
  const none = (text: string) => <p className="rounded-2xl bg-card px-1 py-2 text-sm text-muted-foreground">{text}</p>;
  // The Groups tab: posts from groups as a personal feed (⚙ tunes it), the groups at the right, or as a row on top where there is no right column;
  // ?all shows every group to join.
  if (!(await searchParams).all) {
    const section = await getSection(BLOG_SECTION);
    if (!section) notFound();
    const [categories, counts] = await Promise.all([getCategories(section.id), categoryCounts(section.id, section.kind, lang)]);
    const strip = (list: typeof groups) => (
      <ul className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3">
        {list.map((g) => {
          const pic = publicUrl(g.avatarKey);
          return (
            <li key={g.id} className="w-20 shrink-0">
              <Link href={href(lang, `/community/groups/${g.slug}`)} className="flex flex-col items-center gap-1.5 text-center">
                {pic ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pic} alt="" className="size-16 rounded-2xl object-cover" />
                ) : (
                  <GroupIcon slug={g.slug} category={g.category} className="size-16" />
                )}
                <span className="line-clamp-2 text-xs font-medium leading-tight">{lang === "en" ? g.nameEn : g.nameBn}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
    return (
      <>
        <h1 className="sr-only">{G.title}</h1>
        <BlogHome
          locale={lang}
          sectionId={section.id}
          categories={categories}
          counts={counts}
          community
          kind="groups"
          search={<ScopeSearch locale={lang} scope="groups" label={G.search} />}
          right={<><RulesCard locale={lang} /><GroupsCard locale={lang} /></>}
          extra={
            <section className="bg-card p-3 shadow-soft sm:rounded-2xl xl:hidden">
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[15px] font-bold">{G.title}</h2>
                <Link href={`${href(lang, "/community/groups")}?all=1`} className="text-sm font-semibold text-muted-foreground hover:text-foreground">
                  {G.seeAll}
                </Link>
              </div>
              {user ? <GroupTabs count={mine.length} labels={G} mine={mine.length ? strip(mine) : none(G.noneMine)} more={others.length ? strip(others.slice(0, 12)) : none(G.allJoined)} /> : strip(others.slice(0, 12))}
            </section>
          }
        />
      </>
    );
  }

  const card = (g: (typeof groups)[number]) => (
      <li key={g.id} className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-soft transition hover:shadow-hover">
        <Link href={href(lang, `/community/groups/${g.slug}`)} className="flex items-start gap-3">
          {publicUrl(g.avatarKey) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={publicUrl(g.avatarKey)!} alt="" className="size-12 shrink-0 rounded-2xl object-cover" />
          ) : (
            <GroupIcon slug={g.slug} category={g.category} className="size-12" />
          )}
          <span className="min-w-0">
            <span className="block font-semibold leading-snug">{lang === "en" ? g.nameEn : g.nameBn}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {/* A new group says so instead of "0 members · 0 posts". */}
              {[g.memberCount > 0 && `${n(g.memberCount)} ${G.members}`, g.postCount > 0 && `${n(g.postCount)} ${G.posts}`].filter(Boolean).join(" · ") || G.fresh}
            </span>
          </span>
        </Link>
        <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted-foreground">{lang === "en" ? g.descriptionEn : g.descriptionBn}</p>
        <JoinButton groupId={g.id} joined={g.joined} locale={lang} G={G} className="mt-3 w-full" />
      </li>
  );
  const byLevel = (
      <div className="flex flex-col gap-6">
        {/* The sections that fit this member come first (the order of their first group). */}
        {[...GROUP_CATEGORIES].sort((a, b) => firstAt(a) - firstAt(b)).map((cat) => {
          const list = others.filter((g) => g.category === cat);
          if (!list.length) return null;
          return (
            <section key={cat}>
              <h2 className="mb-2.5 px-1 text-sm font-bold uppercase tracking-wide text-muted-foreground">{G.cats[cat]}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {list.map(card)}
              </ul>
            </section>
          );
        })}
      </div>
  );

  return (
    <CommunityFrame locale={lang} left={<MyGroupsRail locale={lang} />} right={<><RulesCard locale={lang} /><GroupsCard locale={lang} /></>}>
      <header className="mb-4 rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
        <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
          <UsersRound className="size-6" /> {G.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{G.text}</p>
      </header>
      {user ? (
        <GroupTabs count={mine.length} labels={G} mine={mine.length ? <ul className="grid gap-3 sm:grid-cols-2">{mine.map(card)}</ul> : none(G.noneMine)} more={others.length ? byLevel : none(G.allJoined)} />
      ) : (
        byLevel
      )}
    </CommunityFrame>
  );
}

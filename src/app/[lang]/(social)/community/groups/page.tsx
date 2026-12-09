import type { Metadata } from "next";
import { UsersRound } from "lucide-react";
import { notFound } from "next/navigation";

import { GroupIcon } from "@/components/forum/group-icon";
import { JoinButton } from "@/components/forum/group-parts";
import { MyGroupsRail } from "@/components/forum/my-groups-rail";
import { RulesCard } from "@/components/social/composer";
import { CommunityFrame } from "@/components/social/frame";
import Link from "@/components/ui/link";
import { getSessionUser } from "@/lib/auth/session";
import { GROUP_CATEGORIES, listGroups } from "@/lib/forum/groups";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/community/groups">): Promise<Metadata> {
  const { lang } = await params;
  const G = getDict(isLocale(lang) ? lang : "bn").groups;
  return { title: G.title, description: G.text, alternates: { canonical: `/${lang}/community/groups` } };
}

/** Every group, by level (SSC, HSC, admission, jobs, general), with join buttons. */
export default async function GroupsPage({ params }: PageProps<"/[lang]/community/groups">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await getSessionUser();
  const G = getDict(lang).groups;
  const n = (v: number) => formatNumber(v, lang);
  const groups = await listGroups(user?.id ?? null).catch(() => []);

  return (
    <CommunityFrame locale={lang} left={<MyGroupsRail locale={lang} />} right={<RulesCard locale={lang} />}>
      <header className="mb-4 rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
        <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
          <UsersRound className="size-6" /> {G.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{G.text}</p>
      </header>
      <div className="flex flex-col gap-6">
        {GROUP_CATEGORIES.map((cat) => {
          const list = groups.filter((g) => g.category === cat);
          if (!list.length) return null;
          return (
            <section key={cat}>
              <h2 className="mb-2.5 px-1 text-sm font-bold uppercase tracking-wide text-muted-foreground">{G.cats[cat]}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {list.map((g) => (
                  <li key={g.id} className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-soft transition hover:shadow-hover">
                    <Link href={href(lang, `/community/groups/${g.slug}`)} className="flex items-start gap-3">
                      <GroupIcon slug={g.slug} category={g.category} className="size-12" />
                      <span className="min-w-0">
                        <span className="block font-semibold leading-snug">{lang === "en" ? g.nameEn : g.nameBn}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {n(g.memberCount)} {G.members} · {n(g.postCount)} {G.posts}
                        </span>
                      </span>
                    </Link>
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted-foreground">{lang === "en" ? g.descriptionEn : g.descriptionBn}</p>
                    <JoinButton groupId={g.id} joined={g.joined} locale={lang} G={G} className="mt-3 w-full" />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </CommunityFrame>
  );
}

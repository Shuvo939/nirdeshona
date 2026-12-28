import { cache } from "react";

import Link from "@/components/ui/link";
import { getSessionUser } from "@/lib/auth/session";
import { personalGroups } from "@/lib/feed/learn";
import { listGroups } from "@/lib/forum/groups";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";
import { cn, href } from "@/lib/utils";

import { GroupIcon } from "./group-icon";
import { GroupTabs } from "./group-tabs";

type Group = { id: string; slug: string; category: string; nameBn: string; nameEn: string; avatarKey?: string | null; joined: boolean };
const SHOWN = 12;

/** Joined first, then what fits this member (or the usual order for a visitor). Read once for a page. */
const groupsFor = cache(async (): Promise<Group[]> => {
  const user = await getSessionUser();
  return personalGroups(user?.id ?? null, await listGroups(user?.id ?? null)).catch(() => []);
});

function Rows({ locale, list, current }: { locale: Locale; list: Group[]; current?: string }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {list.map((g) => {
        const pic = publicUrl(g.avatarKey);
        return (
          <li key={g.id}>
            <Link
              href={href(locale, `/community/groups/${g.slug}`)}
              aria-current={g.slug === current ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-xl px-2 py-1.5 text-[15px] font-medium transition hover:bg-foreground/[0.05]", g.slug === current && "bg-foreground/[0.06] font-semibold")}
            >
              {pic ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pic} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
              ) : (
                <GroupIcon slug={g.slug} category={g.category} className="size-9 rounded-lg" />
              )}
              <span className="line-clamp-2 min-w-0 leading-snug">{locale === "en" ? g.nameEn : g.nameBn}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The groups in the right-hand column of wide screens: this member's own and others for them, as two tabs. A visitor sees one list. */
export async function GroupsCard({ locale, current }: { locale: Locale; current?: string }) {
  const G = getDict(locale).groups;
  const [user, all] = await Promise.all([getSessionUser(), groupsFor()]);
  if (!all.length) return null;
  const mine = all.filter((g) => g.joined);
  const rest = all.filter((g) => !g.joined).slice(0, SHOWN);
  const none = (text: string) => <p className="px-2 py-1 text-sm text-muted-foreground">{text}</p>;
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{G.title}</h2>
        <Link href={`${href(locale, "/community/groups")}?all=1`} className="text-sm font-semibold text-muted-foreground hover:text-foreground">
          {G.seeAll}
        </Link>
      </div>
      {user ? (
        <GroupTabs
          count={mine.length}
          labels={G}
          mine={<div className="-mx-2">{mine.length ? <Rows locale={locale} list={mine} current={current} /> : none(G.noneMine)}</div>}
          more={<div className="-mx-2">{rest.length ? <Rows locale={locale} list={rest} current={current} /> : none(G.allJoined)}</div>}
        />
      ) : (
        <div className="-mx-2">
          <Rows locale={locale} list={rest} current={current} />
        </div>
      )}
    </section>
  );
}

/** "My groups" under the community menu, only while there is no right-hand column for them (below xl). */
export async function MyGroupsRail({ locale, current }: { locale: Locale; current?: string }) {
  if (!(await getSessionUser())) return null;
  const G = getDict(locale).groups;
  const mine = (await groupsFor()).filter((g) => g.joined);
  return (
    <div className="border-t border-border pt-3 xl:hidden">
      <p className="mb-1 px-2.5 text-xs font-semibold text-muted-foreground">{G.mine}</p>
      {mine.length ? <Rows locale={locale} list={mine} current={current} /> : <p className="px-2.5 text-sm text-muted-foreground">{G.noneMine}</p>}
    </div>
  );
}

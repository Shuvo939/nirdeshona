import Link from "@/components/ui/link";
import { getSessionUser } from "@/lib/auth/session";
import { personalGroups } from "@/lib/feed/learn";
import { myGroups } from "@/lib/forum/groups";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { GroupIcon } from "./group-icon";

/** "My groups" under the community menu (signed-in members on the group pages). */
export async function MyGroupsRail({ locale }: { locale: Locale }) {
  const user = await getSessionUser();
  if (!user) return null;
  const G = getDict(locale).groups;
  const list = await myGroups(user.id)
    .then((rows) => personalGroups(user.id, rows.map((r) => ({ ...r, memberCount: 0, postCount: 0, joined: true }))))
    .catch(() => []);
  return (
    <div className="border-t border-border pt-3">
      <p className="mb-1 px-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{G.mine}</p>
      {list.length === 0 ? (
        <p className="px-2.5 text-sm text-muted-foreground">{G.noneMine}</p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {list.map((g) => (
            <li key={g.id}>
              <Link href={href(locale, `/community/groups/${g.slug}`)} className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-sm font-medium transition hover:bg-foreground/[0.05]">
                <GroupIcon slug={g.slug} category={g.category} className="size-7 rounded-lg" />
                <span className="truncate">{locale === "en" ? g.nameEn : g.nameBn}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

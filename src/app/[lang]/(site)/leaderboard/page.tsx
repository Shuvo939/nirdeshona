import type { Metadata } from "next";
import { Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { MyStanding } from "@/components/community/my-standing";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { leaderboard } from "@/lib/points";
import { levelOf } from "@/lib/points/rules";
import { profileHref } from "@/lib/profile/link";
import { cn, href } from "@/lib/utils";

// The snapshot behind it changes every few hours; a short cache keeps page views off the database.
export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[lang]/leaderboard">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const T = getDict(lang).points;
  return { title: T.leaderboard, description: T.leaderboardText, alternates: { canonical: href(lang, "/leaderboard") } };
}

/** Most active members, this week and all time (Step 9). */
export default async function LeaderboardPage({ params }: PageProps<"/[lang]/leaderboard">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const T = t.points;
  const n = (v: number) => formatNumber(v, lang);
  const [week, all] = await Promise.all([leaderboard("week", 20).catch(() => []), leaderboard("all", 50).catch(() => [])]);

  const board = (title: string, rows: typeof all, showLevel: boolean) => (
    <section className="rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-6">
      <h2 className="flex items-center gap-2 text-xl">
        <Trophy className="size-5 text-warning" /> {title}
      </h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{T.empty}</p>
      ) : (
        <ol className="mt-3 flex flex-col">
          {rows.map((r, i) => (
            <li key={r.id}>
              <Link href={profileHref(lang, r)} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-muted">
                <span className={cn("w-7 shrink-0 text-center font-bold tabular-nums", i < 3 ? "text-warning" : "text-muted-foreground")}>{n(i + 1)}</span>
                <UserAvatar name={r.name} image={r.image} className="size-10 text-sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.name}</span>
                  {showLevel && <span className="block text-xs text-muted-foreground">{T.level.replace("{n}", n(levelOf(r.points).level))} · {levelOf(r.points).name[lang]}</span>}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {n(r.points)} <span className="text-xs font-normal text-muted-foreground">{T.points}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  return (
    <>
      <PageHero title={T.leaderboard} text={T.leaderboardText} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: T.leaderboard }]} />
      <div className="mx-auto max-w-5xl px-4 pb-5 empty:hidden">
        <MyStanding locale={lang} labels={{ title: t.forYou.myPlace, none: t.forYou.noPoints, cta: t.forYou.toCommunity, rank: t.exams.rank, week: T.week, points: T.points }} />
      </div>
      <div className="mx-auto grid max-w-5xl items-start gap-5 px-4 pb-6 lg:grid-cols-[1fr_1.3fr]">
        {board(T.week, week, false)}
        {board(T.allTime, all, true)}
      </div>
    </>
  );
}

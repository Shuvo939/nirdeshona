"use client";

import { ArrowRight } from "@/components/icons";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { levelOf } from "@/lib/points/rules";
import { href } from "@/lib/utils";

type Mine = { total: number; week: number; rank: number | null };

/** The signed-in member's own line above the leaderboard; nothing for guests. */
export function MyStanding({ locale, labels: L }: { locale: Locale; labels: { title: string; none: string; cta: string; rank: string; week: string; points: string } }) {
  const { user } = useAccount();
  const [p, setP] = useState<Mine | null>(null);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetch("/api/me/points", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Mine & { ok: boolean }>) : null))
      .then((d) => alive && d?.ok && setP(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user]);
  if (!user || !p) return null;
  const n = (v: number) => formatNumber(v, locale);
  const facts: [string, string][] = [
    ...(p.rank ? [[L.rank, `#${n(p.rank)}`] as [string, string]] : []),
    [L.points, n(p.total)],
    [L.week, n(p.week)],
  ];
  return (
    <section aria-label={L.title} className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar name={user.name} image={user.image} className="size-12" />
        <div className="min-w-0">
          <h2 className="text-lg font-bold">{L.title}</h2>
          <p className="text-sm text-muted-foreground">{p.total > 0 ? levelOf(p.total).name[locale] : L.none}</p>
        </div>
      </div>
      {p.total > 0 ? (
        <dl className="grid auto-cols-fr grid-flow-col gap-2">
          {facts.map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-muted/70 px-4 py-2 text-center">
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="text-lg font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <Link href={href(locale, "/community")} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background">
          {L.cta} <ArrowRight className="size-4" />
        </Link>
      )}
    </section>
  );
}

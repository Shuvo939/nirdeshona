"use client";

import { Award, BookOpenCheck } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { cn } from "@/lib/utils";

import { AppList, AppRow, GroupTitle } from "./app-list";
import { useCourseMe } from "./me";
import { useKit } from "./kit-context";

/** The signed-in student's own part of the course home: the week, lessons to read again, badges. (Progress and "next" are in the page's first card.) */
export function IctDashboard({ L, locale }: { L: IctLabels; locale: Locale }) {
  const kit = useKit();
  const { me } = useCourseMe();
  if (!me) return null;
  const n = (x: number) => formatNumber(x, locale);
  const base = `/${locale}${kit.path}`;
  const max = Math.max(1, ...me.week.map((d) => d.count));
  return (
    <section className="grid gap-6 lg:grid-cols-2 lg:items-start" aria-label={L.progress}>
      <div className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
        <h2 className="font-bold">{L.week}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {L.streak.replace("{n}", n(me.streak))}, {L.xp.replace("{n}", n(me.xp))}
        </p>
        <div className="mt-4 flex h-20 items-end gap-2">
          {me.week.map((d) => (
            <span key={d.day} className="flex h-full flex-1 flex-col justify-end gap-1 text-center">
              <span title={`${d.day}: ${d.count}`} className={cn("block rounded-lg", d.count ? "bg-success" : "bg-muted")} style={{ height: `${Math.max(10, (d.count / max) * 100)}%` }} />
              <span className="text-[11px] leading-none text-muted-foreground">{new Date(`${d.day.slice(0, 10)}T00:00:00Z`).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", { weekday: "short", timeZone: "UTC" })}</span>
            </span>
          ))}
        </div>
        <h3 className="mt-5 flex items-center gap-1.5 text-sm font-bold">
          <Award className="size-4" /> {L.badges}
        </h3>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {me.badges.map((b) => (
            <li key={b.id} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", b.got ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>
              {L.badgeNames[b.id] ?? b.id}
            </li>
          ))}
        </ul>
      </div>
      {me.weak.length > 0 && (
        <div>
          <GroupTitle>
            <span className="flex items-center gap-2">
              <BookOpenCheck className="size-5" /> {L.weak}
            </span>
          </GroupTitle>
          <AppList>
            {me.weak.map((w) => (
              <AppRow key={w.key} href={`${base}/${w.chapter}/${w.lesson}`} title={w.title} trail={<span className="text-sm font-bold tabular-nums text-danger">{n(w.score)}/{n(w.total)}</span>} />
            ))}
          </AppList>
        </div>
      )}
    </section>
  );
}

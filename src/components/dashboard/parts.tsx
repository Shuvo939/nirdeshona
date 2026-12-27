import { Award, ChevronRight, Hourglass } from "@/components/icons";
import Link from "@/components/ui/link";
import type { ReactNode } from "react";

import { CourseCover } from "@/components/course/course-cover";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

/* Building blocks shared by the dashboard's own pages. */

export function EmptyBox({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{children}</p>;
}

export type CourseItem = {
  id: string;
  slug: string;
  title: string;
  coverKey: string | null;
  category?: string | null;
  done: number;
  total: number;
  completedAt: Date | null;
  lastLessonId: string | null;
  serial: string | null;
};

export function CourseList({ items, locale, labels }: { items: CourseItem[]; locale: Locale; labels: { lessons: string; continue: string; start: string; viewCertificate: string } }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((c) => {
        const p = c.total ? Math.round((c.done / c.total) * 100) : 0;
        const go = c.lastLessonId ? `/courses/${c.slug}/learn/${c.lastLessonId}` : `/courses/${c.slug}`;
        return (
          <li key={c.id} className="flex gap-3 rounded-3xl border border-border bg-card p-3 shadow-soft">
            <Link href={href(locale, go)} className="w-24 shrink-0 overflow-hidden rounded-2xl sm:w-28">
              <CourseCover coverKey={c.coverKey} seed={c.slug} category={c.category} className="aspect-[4/3] size-full" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-1 pr-1">
              <Link href={href(locale, go)} className="line-clamp-2 font-semibold leading-snug hover:underline">
                {c.title}
              </Link>
              <div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {formatNumber(c.done, locale)}/{formatNumber(c.total, locale)} {labels.lessons}
                  </span>
                  <span className="tabular-nums">{formatNumber(p, locale)}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", c.completedAt ? "bg-success" : "bg-foreground")} style={{ width: `${p}%` }} />
                </div>
              </div>
              {c.serial ? (
                <Link href={href(locale, `/certificates/${c.serial}`)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                  <Award className="size-4" /> {labels.viewCertificate}
                </Link>
              ) : (
                <Link href={href(locale, go)} className="text-sm font-semibold hover:underline">
                  {c.done ? labels.continue : labels.start} →
                </Link>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export type AttemptItem = { id: string; title: string; status: string; score: number; max: number; startedAt: Date; visible: boolean };

export function AttemptList({ items, locale, labels }: { items: AttemptItem[]; locale: Locale; labels: { continue: string; grading: string } }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((a) => {
        const show = a.status === "graded" && a.visible;
        const p = a.max > 0 ? Math.round((a.score / a.max) * 100) : 0;
        return (
          <li key={a.id}>
            <Link
              href={href(locale, `/exams/attempt/${a.id}`)}
              className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-soft transition sm:p-4"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{a.title}</span>
                <span className="text-xs text-muted-foreground">{formatDate(a.startedAt, locale, true)}</span>
                {show && (
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
                    <span className={cn("block h-full rounded-full", p >= 80 ? "bg-success" : p >= 50 ? "bg-foreground" : "bg-warning")} style={{ width: `${p}%` }} />
                  </span>
                )}
              </span>
              {show ? (
                <span className="shrink-0 text-right">
                  <span className="block text-lg font-bold tabular-nums">
                    {formatNumber(a.score, locale)}/{formatNumber(a.max, locale)}
                  </span>
                  <span className="text-xs text-muted-foreground">{formatNumber(p, locale)}%</span>
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-warning">
                  <Hourglass className="size-3.5" /> {a.status === "in_progress" ? labels.continue : labels.grading}
                </span>
              )}
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** A number with a tinted icon: the dashboard's stat card. */
export function StatCard({ icon, label, value, tint }: { icon: ReactNode; label: string; value: ReactNode; tint: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-soft">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", tint)}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-2xl leading-none tabular-nums">{value}</span>
        <span className="mt-1 line-clamp-2 block text-xs leading-snug text-muted-foreground sm:text-sm">{label}</span>
      </span>
    </div>
  );
}

import { CalendarDays, MapPin, Users, Wallet } from "lucide-react";

import Link from "@/components/ui/link";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import type { TuitionCard } from "@/lib/tutors/tuition";
import { districtName } from "@/lib/tutors/places";
import { cn, href } from "@/lib/utils";

/** Heading for a post: class and subjects (no names, no phone). */
export function tuitionHeading(p: { levelSlug: string; subjects: string[] }, levelNames: Record<string, string>) {
  return `${levelNames[p.levelSlug] ?? p.levelSlug} · ${p.subjects.slice(0, 3).join(", ")}${p.subjects.length > 3 ? " …" : ""}`;
}

export function TuitionCardView({
  p,
  locale,
  L,
  levelNames,
  badge,
}: {
  p: TuitionCard;
  locale: Locale;
  L: Dict["tuition"];
  levelNames: Record<string, string>;
  badge?: { text: string; tone: "ok" | "warn" | "muted" };
}) {
  const n = (x: number) => formatNumber(x, locale);
  return (
    <Link href={href(locale, `/tuition/${p.id}`)} className="group flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-bold leading-snug group-hover:underline">{tuitionHeading(p, levelNames)}</h3>
        {badge && (
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
              badge.tone === "ok" ? "bg-success-soft text-success" : badge.tone === "warn" ? "bg-warning-soft text-warning" : "bg-muted text-muted-foreground",
            )}
          >
            {badge.text}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-full bg-muted px-2.5 py-1 font-semibold">{L.modes[p.mode as keyof typeof L.modes] ?? p.mode}</span>
        <span className="rounded-full border border-border px-2.5 py-1">{L.days.replace("{n}", n(p.daysPerWeek))}</span>
        {p.tutorGender !== "any" && <span className="rounded-full border border-border px-2.5 py-1">{L.tutorGenders[p.tutorGender as "male" | "female"]}</span>}
        {p.students > 1 && <span className="rounded-full border border-border px-2.5 py-1">{L.students.replace("{n}", n(p.students))}</span>}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-border pt-3 text-sm">
        <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
          <MapPin className="size-4 shrink-0" />
          <span className="truncate">{[p.area, districtName(p.district, locale)].filter(Boolean).join(", ")}</span>
        </span>
        <span className="flex items-center gap-1.5 font-bold">
          <Wallet className="size-4 text-muted-foreground" />৳{n(p.salary)}
          {L.perMonth}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <CalendarDays className="size-3.5" />
          {formatDate(p.createdAt, locale)}
        </span>
        <span className="flex items-center gap-1">
          <Users className="size-3.5" />
          {L.applicants.replace("{n}", n(p.applications))}
        </span>
      </div>
    </Link>
  );
}

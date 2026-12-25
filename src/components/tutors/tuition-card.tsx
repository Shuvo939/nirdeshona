import { CircleCheck, MapPin } from "@/components/icons";

import { TutorIcon } from "@/components/icons/nd-icons";
import Link from "@/components/ui/link";
import { formatNumber, timeAgo, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import type { TuitionCard } from "@/lib/tutors/tuition";
import { districtName } from "@/lib/tutors/places";
import { cn, href } from "@/lib/utils";

/** Heading for a post: class and subjects (no names, no phone). */
export function tuitionHeading(p: { levelSlug: string; subjects: string[] }, levelNames: Record<string, string>) {
  return `${levelNames[p.levelSlug] ?? p.levelSlug} · ${p.subjects.slice(0, 3).join(", ")}${p.subjects.length > 3 ? " …" : ""}`;
}

/**
 * A tuition post as a LinkedIn-jobs style row: an icon tile, the class and subjects as the title,
 * where it is, the pay and the main facts on one line, then applicants and age. Rows sit in one card
 * (TuitionList) separated by hairlines.
 */
export function TuitionCardView({
  p,
  locale,
  L,
  levelNames,
  badge,
  match,
}: {
  p: TuitionCard;
  locale: Locale;
  L: Dict["tuition"];
  levelNames: Record<string, string>;
  badge?: { text: string; tone: "ok" | "warn" | "muted" };
  /** Show "Good match" (the "for you" list). */
  match?: boolean;
}) {
  const n = (x: number) => formatNumber(x, locale);
  const facts = [L.modes[p.mode as keyof typeof L.modes] ?? p.mode, L.days.replace("{n}", n(p.daysPerWeek)), p.tutorGender !== "any" ? L.tutorGenders[p.tutorGender as "male" | "female"] : null, p.students > 1 ? L.students.replace("{n}", n(p.students)) : null].filter(Boolean);
  return (
    <Link href={href(locale, `/tuition/${p.id}`)} className="group flex gap-3 px-4 py-4 transition hover:bg-foreground/[0.03] sm:px-5">
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted text-foreground/80">
        <TutorIcon className="size-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="text-[16px] font-semibold leading-snug text-foreground group-hover:underline">{tuitionHeading(p, levelNames)}</span>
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
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1 text-sm text-foreground/80">
          <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{[p.area, districtName(p.district, locale)].filter(Boolean).join(", ")}</span>
        </span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">
            ৳{n(p.salary)}
            {L.perMonth}
          </span>
          {facts.map((x) => (
            <span key={x}> · {x}</span>
          ))}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {match && (
            <span className="inline-flex items-center gap-1 font-semibold text-success">
              <CircleCheck className="size-3.5" /> {L.match}
            </span>
          )}
          <span>{timeAgo(p.createdAt, locale)}</span>
          <span aria-hidden>·</span>
          <span>{L.applicants.replace("{n}", n(p.applications))}</span>
        </span>
      </span>
    </Link>
  );
}

/** One white card holding tuition rows, LinkedIn style. */
export function TuitionList({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col divide-y divide-border overflow-hidden bg-card shadow-soft sm:rounded-2xl", className)}>{children}</div>;
}

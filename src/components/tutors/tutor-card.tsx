import { MapPin } from "@/components/icons";

import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import type { TutorCard } from "@/lib/tutors";
import { districtName } from "@/lib/tutors/places";
import { averageRating } from "@/lib/tutors/rules";
import { href } from "@/lib/utils";

import { Stars } from "./stars";

export function feeText(min: number | null, max: number | null, locale: Locale, L: Dict["tutors"]): string {
  const n = (x: number) => `৳${formatNumber(x, locale)}`;
  if (min == null && max == null) return L.feeAsk;
  if (min != null && max != null && min !== max) return `${n(min)}–${formatNumber(max, locale)}${L.perMonth}`;
  return `${n((min ?? max)!)}${L.perMonth}`;
}

/**
 * One tutor in the directory, LinkedIn-people style: photo, name with the verified tick, headline,
 * place and fee on one line, rating or experience, then up to four subjects. Rows sit in one card.
 */
export function TutorCardView({ t, locale, L, levelNames }: { t: TutorCard; locale: Locale; L: Dict["tutors"]; levelNames: Record<string, string> }) {
  const avg = averageRating(t.ratingSum, t.ratingCount);
  const tags = [...t.subjects.slice(0, 3), ...t.levels.slice(0, 2).map((l) => levelNames[l] ?? l)];
  return (
    <Link href={href(locale, `/tutors/${t.code}`)} className="group flex gap-3 px-4 py-4 transition hover:bg-foreground/[0.03] sm:px-5">
      <UserAvatar name={t.name} image={t.image} className="size-14 shrink-0 rounded-full text-lg" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[16px] font-semibold leading-snug">
          <span className="truncate group-hover:underline">{t.name}</span>
          <VerifiedBadge label={L.verified} className="size-4 shrink-0" />
        </span>
        <span className="mt-0.5 line-clamp-2 block text-sm text-foreground/80">{t.headline}</span>
        <span className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" />
          <span>
            {districtName(t.district, locale)}
            {t.modes.includes("online") && ` · ${L.modes.online}`}
          </span>
          <span aria-hidden>·</span>
          <span className="font-semibold text-foreground">{feeText(t.feeMin, t.feeMax, locale, L)}</span>
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-xs">
          {avg != null ? (
            <>
              <Stars value={avg} className="text-[12px]" label={L.review.stars.replace("{n}", formatNumber(avg, locale))} />
              <span className="font-semibold tabular-nums">{formatNumber(avg, locale)}</span>
              <span className="text-muted-foreground">({formatNumber(t.ratingCount, locale)})</span>
            </>
          ) : (
            <span className="text-muted-foreground">{t.experienceYears > 0 ? L.years.replace("{n}", formatNumber(t.experienceYears, locale)) : L.fresh}</span>
          )}
        </span>
        {tags.length > 0 && (
          <span className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((x) => (
              <span key={x} className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-foreground/80">
                {x}
              </span>
            ))}
          </span>
        )}
      </span>
    </Link>
  );
}

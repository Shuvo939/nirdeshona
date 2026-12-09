import { MapPin, Wallet } from "lucide-react";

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

/** One tutor in the directory: photo, name, headline, rating, subjects, place and fee. */
export function TutorCardView({ t, locale, L, levelNames }: { t: TutorCard; locale: Locale; L: Dict["tutors"]; levelNames: Record<string, string> }) {
  const avg = averageRating(t.ratingSum, t.ratingCount);
  return (
    <Link href={href(locale, `/tutors/${t.code}`)} className="group flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5">
      <div className="flex items-start gap-3">
        <UserAvatar name={t.name} image={t.image} className="size-14 text-lg" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-bold leading-snug">
            <span className="truncate group-hover:underline">{t.name}</span>
            <VerifiedBadge label={L.verified} className="size-4" />
          </p>
          <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{t.headline}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm">
            {avg != null ? (
              <>
                <Stars value={avg} className="text-[13px]" label={L.review.stars.replace("{n}", formatNumber(avg, locale))} />
                <span className="font-semibold tabular-nums">{formatNumber(avg, locale)}</span>
                <span className="text-muted-foreground">({formatNumber(t.ratingCount, locale)})</span>
              </>
            ) : (
              <span className="text-muted-foreground">{t.experienceYears > 0 ? L.years.replace("{n}", formatNumber(t.experienceYears, locale)) : L.fresh}</span>
            )}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {t.subjects.slice(0, 4).map((s) => (
          <span key={s} className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
            {s}
          </span>
        ))}
        {t.levels.slice(0, 3).map((l) => (
          <span key={l} className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
            {levelNames[l] ?? l}
          </span>
        ))}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border pt-3 text-sm">
        <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
          <MapPin className="size-4 shrink-0" />
          <span className="truncate">
            {districtName(t.district, locale)}
            {t.modes.includes("online") && ` · ${L.modes.online}`}
          </span>
        </span>
        <span className="flex items-center gap-1.5 font-semibold">
          <Wallet className="size-4 text-muted-foreground" />
          {feeText(t.feeMin, t.feeMax, locale, L)}
        </span>
      </div>
    </Link>
  );
}

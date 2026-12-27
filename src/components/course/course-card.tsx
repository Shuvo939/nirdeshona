import { BookOpen, ClipboardCheck, Clock, FileDown, FileText, PlayCircle, Star, Users } from "@/components/icons";
import Link from "@/components/ui/link";

import type { CourseCard as Card } from "@/lib/courses";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { CourseCover } from "./course-cover";

export const KIND_ICON = { text: FileText, video: PlayCircle, pdf: FileDown, quiz: ClipboardCheck } as const;

export function minutesLabel(min: number, locale: Locale) {
  const t = getDict(locale).courses;
  if (min < 60) return `${formatNumber(min, locale)} ${t.minutes}`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${formatNumber(h, locale)} ${t.hours}${m ? ` ${formatNumber(m, locale)} ${t.minutes}` : ""}`;
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className ?? ""}`} aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`size-3.5 ${i <= Math.round(value) ? "fill-accent text-accent" : "text-border"}`} />
      ))}
    </span>
  );
}

/**
 * Phones: a row (cover at the left, words at the right), so several courses fit on a screen; from `sm` a card
 * with the cover on top. `heading`: h2 where the cards sit right under the page title, else h3 under a section.
 */
export function CourseCard({ c, locale, heading: H = "h3", done }: { c: Card; locale: Locale; heading?: "h2" | "h3"; /** The member finished it. */ done?: boolean }) {
  const t = getDict(locale).courses;
  const price =
    c.access === "pro" ? (
      <span className="rounded-full bg-foreground px-2.5 py-0.5 font-semibold text-background">
        {t.pro}
        {c.priceBdt ? ` · ৳${formatNumber(c.priceBdt, locale)}` : ""}
      </span>
    ) : c.access === "mixed" ? (
      <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-foreground">{t.mixed}</span>
    ) : (
      <span className="rounded-full bg-success-soft px-2.5 py-0.5 font-semibold text-success">{t.free}</span>
    );
  return (
    <Link
      href={href(locale, c.path ?? `/courses/${c.slug}`)}
      className="group flex gap-3.5 rounded-3xl bg-card p-3.5 shadow-soft transition duration-200 hover:shadow-hover sm:flex-col sm:gap-0 sm:overflow-hidden sm:p-0"
    >
      <CourseCover coverKey={c.coverKey} seed={c.slug} category={c.category} className="aspect-square w-[5.5rem] shrink-0 self-start rounded-2xl sm:aspect-[16/8] sm:w-full sm:rounded-none" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:gap-2 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {done ? <span className="rounded-full bg-success-soft px-2.5 py-0.5 font-semibold text-success">{t.completed}</span> : price}
          <span className="rounded-full bg-muted px-2.5 py-0.5 font-semibold">{t.difficulty[c.difficulty]}</span>
          {c.locale && c.locale !== locale && <span className="rounded-full bg-muted px-2.5 py-0.5 font-semibold text-muted-foreground">{c.locale === "en" ? "English" : "বাংলা"}</span>}
        </div>
        <H className="line-clamp-2 text-base font-bold leading-snug sm:text-lg">{c.title}</H>
        {c.subtitle && <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">{c.subtitle}</p>}
        <p className="mt-auto flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <BookOpen className="size-3.5" /> {formatNumber(c.lessons, locale)} {t.lessons}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" /> {minutesLabel(c.minutes, locale)}
          </span>
          {c.students > 0 && (
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" /> {formatNumber(c.students, locale)}
            </span>
          )}
          {c.rating !== null && (
            <span className="inline-flex items-center gap-1" title={`${formatNumber(c.reviews, locale)} ${t.reviews}`}>
              <Star className="size-3.5 fill-accent text-accent" /> {formatNumber(c.rating, locale)}
            </span>
          )}
        </p>
      </div>
    </Link>
  );
}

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

/** `heading`: h2 where the cards sit right under the page title (the courses page), else h3 under a section. */
export function CourseCard({ c, locale, heading: H = "h3" }: { c: Card; locale: Locale; heading?: "h2" | "h3" }) {
  const t = getDict(locale).courses;
  return (
    <Link
      href={href(locale, c.path ?? `/courses/${c.slug}`)}
      className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-hover"
    >
      <CourseCover title={c.title} coverKey={c.coverKey} seed={c.slug} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-secondary px-2.5 py-0.5 font-semibold text-primary">{t.difficulty[c.difficulty]}</span>
          {c.featured && <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-warning">{t.featured}</span>}
          {c.locale && c.locale !== locale && <span className="rounded-full border border-border px-2.5 py-0.5 font-semibold text-muted-foreground">{c.locale === "en" ? "English" : "বাংলা"}</span>}
          {c.access === "pro" ? (
            <span className="ml-auto rounded-full bg-foreground px-2.5 py-0.5 font-semibold text-background">
              {t.pro}
              {c.priceBdt ? ` · ৳${formatNumber(c.priceBdt, locale)}` : ""}
            </span>
          ) : c.access === "mixed" ? (
            <span className="ml-auto rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-foreground">{t.mixed}</span>
          ) : (
            <span className="ml-auto rounded-full bg-success-soft px-2.5 py-0.5 font-semibold text-success">{t.free}</span>
          )}
        </div>
        <H className="text-lg leading-snug text-brand-deep transition group-hover:text-primary">{c.title}</H>
        {c.subtitle && <p className="line-clamp-2 text-sm text-muted-foreground">{c.subtitle}</p>}
        {c.instructor && <p className="text-xs text-muted-foreground">{c.instructor}</p>}
        {c.rating !== null && (
          <p className="flex items-center gap-1.5 text-sm">
            <b className="text-warning">{formatNumber(c.rating, locale)}</b>
            <Stars value={c.rating} />
            <span className="text-xs text-muted-foreground">({formatNumber(c.reviews, locale)})</span>
          </p>
        )}
        <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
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
        </p>
      </div>
    </Link>
  );
}

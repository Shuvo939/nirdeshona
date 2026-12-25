import { Briefcase, CalendarClock, GraduationCap, Users } from "@/components/icons";

import Link from "@/components/ui/link";
import { daysLeft, phaseOf, type Phase } from "@/lib/circulars/rules";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

export type CardCircular = {
  slug: string;
  kind: string;
  titleBn: string;
  titleEn: string | null;
  organization: string;
  posts: number | null;
  applyFrom: string | null;
  applyUntil: string | null;
  examDate: string | null;
};

const PHASE_TONE: Record<Phase, string> = {
  upcoming: "bg-secondary text-foreground",
  open: "bg-success-soft text-success",
  closing: "bg-warning-soft text-warning",
  closed: "bg-muted text-muted-foreground",
};

/** The deadline line: "৫ দিন বাকি", "আজই শেষ দিন", "শুরু ২০ ডিসেম্বর" or the closing date. */
export function deadlineText(c: CardCircular, today: string, lang: Locale, L: Dict["circulars"]): string | null {
  const p = phaseOf(c, today);
  if (p === "upcoming" && c.applyFrom) return L.startsOn.replace("{d}", formatDate(c.applyFrom, lang));
  if (!c.applyUntil) return null;
  if (p === "closed") return `${L.deadline}: ${formatDate(c.applyUntil, lang)}`;
  const n = daysLeft(c.applyUntil, today);
  return n === 0 ? L.lastDay : `${L.daysLeft.replace("{n}", formatNumber(n, lang))} · ${formatDate(c.applyUntil, lang)}`;
}

export function PhaseChip({ phase, L }: { phase: Phase; L: Dict["circulars"] }) {
  return <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold", PHASE_TONE[phase])}>{L.phase[phase]}</span>;
}

export function CircularCard({ c, today, lang, L, followers }: { c: CardCircular; today: string; lang: Locale; L: Dict["circulars"]; followers?: number }) {
  const phase = phaseOf(c, today);
  const title = lang === "en" && c.titleEn ? c.titleEn : c.titleBn;
  const Icon = c.kind === "admission" ? GraduationCap : Briefcase;
  const line = deadlineText(c, today, lang, L);
  const examIn = c.examDate && c.examDate >= today ? daysLeft(c.examDate, today) : null;
  return (
    <Link href={href(lang, `/circulars/${c.slug}`)} className="group flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-secondary">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-muted-foreground">{c.organization}</p>
          <h3 className="line-clamp-2 font-semibold leading-snug group-hover:underline" lang={lang === "en" && c.titleEn ? "en" : "bn"}>
            {title}
          </h3>
        </div>
        <PhaseChip phase={phase} L={L} />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
        {line && (
          <span className={cn("inline-flex items-center gap-1.5", phase === "closing" && "font-semibold text-warning")}>
            <CalendarClock className="size-4 shrink-0" />
            {line}
          </span>
        )}
        {examIn !== null && <span className="text-muted-foreground">{L.examIn.replace("{n}", formatNumber(examIn, lang))}</span>}
        {c.posts && (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Users className="size-4 shrink-0" />
            {formatNumber(c.posts.toLocaleString("en-US"), lang)}
          </span>
        )}
        {followers ? <span className="text-muted-foreground">{L.followers.replace("{n}", formatNumber(followers, lang))}</span> : null}
      </div>
    </Link>
  );
}

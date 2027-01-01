"use client";

import { Check, Play } from "@/components/icons";
import { BookmarkIcon, NotesIcon, ProgressIcon, SettingsIcon, StudyIcon, TestIcon, TourIcon, TutorIcon } from "@/components/course-kit/course-icons";
import { useCourseTalk } from "@/components/course-kit/talk";
import { openTool } from "@/components/course-kit/course-tools";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";

import type { IctLabels } from "@/lib/i18n/ict";
import { ICT_PRO } from "@/lib/i18n/ict-pro";

import { useCourseMe } from "./me";
import { EnrolButton } from "./pro-gate";
import { openSathi } from "@/components/help/open-sathi";

const GO = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-go px-5 text-[15px] font-semibold text-white transition hover:opacity-90 active:scale-[0.98]";

/** The course home's first card: where the learner is, and one button that opens the next lesson. */
export function ContinueCard({ base, first, locale, labels }: { base: string; first: { href: string; title: string }; locale: Locale; labels: { start: string; continue: string; next: string; done: string } }) {
  const { me, enrolled } = useCourseMe();
  const total = me?.total ?? 0;
  const done = me?.done ?? 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const next = me?.next && enrolled ? { href: `${base}/${me.next.chapter}/${me.next.lesson}`, title: me.next.title } : first;
  const R = 44;
  const C = 2 * Math.PI * R;
  return (
    <div className="rounded-3xl bg-white/10 p-4 sm:p-5">
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 110 110" className="size-20 shrink-0" aria-hidden>
          <circle cx={55} cy={55} r={R} fill="none" className="stroke-white/15" strokeWidth={10} />
          <circle cx={55} cy={55} r={R} fill="none" stroke="var(--go-bright)" strokeWidth={10} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 55 55)" style={{ transition: "stroke-dashoffset .8s", opacity: pct ? 1 : 0 }} />
          <text x={55} y={63} textAnchor="middle" className="fill-white text-[24px] font-bold">{formatNumber(pct, locale)}%</text>
        </svg>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] opacity-75">{me ? labels.done.replace("{d}", formatNumber(done, locale)).replace("{t}", formatNumber(total, locale)) : labels.next}</p>
          <p className="mt-0.5 line-clamp-2 text-lg font-semibold leading-relaxed">{next.title}</p>
        </div>
      </div>
      {enrolled === false && (
        <div className="mt-4">
          <EnrolButton locale={locale} className="h-12 w-full rounded-2xl bg-go text-[15px] text-white hover:opacity-90" />
        </div>
      )}
      <Link href={next.href} className={enrolled === false ? "mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-white/10 px-5 text-[15px] font-semibold transition hover:bg-white/20" : `${GO} mt-4`}>
        <Play className="size-[18px]" /> {enrolled === false ? ICT_PRO[locale].enrol.demoGo : done > 0 ? labels.continue : labels.start}
      </Link>
    </div>
  );
}

/** Phones: the tools that are not in the bottom bar, one tap from the home. */
export function HomeShortcuts({ base, labels, T }: { base: string; T: IctLabels["tools"]; labels: { tests: string; tutor: string; notes: string; progress: string } }) {
  const talk = useCourseTalk();
  const cls = "flex min-w-0 flex-col items-center gap-1.5 rounded-2xl py-2 text-center text-xs font-semibold transition active:scale-95 active:bg-muted";
  const tile = "grid size-12 place-items-center rounded-2xl bg-muted";
  return (
    <div className="grid grid-cols-4 gap-1 border-b border-border bg-background px-2 py-2 sm:hidden">
      <Link href={`${base}/tests`} className={cls}>
        <span className={tile}><TestIcon className="size-6" /></span> {labels.tests}
      </Link>
      <button type="button" onClick={() => openSathi()} className={cls}>
        <span className={tile}><TutorIcon className="size-6" /></span> {labels.tutor}
      </button>
      <button type="button" onClick={() => talk.open("notes")} className={cls}>
        <span className={tile}><NotesIcon className="size-6" /></span> {labels.notes}
      </button>
      <Link href={`${base}/progress`} className={cls}>
        <span className={tile}><ProgressIcon className="size-6" /></span> {labels.progress}
      </Link>
      {([["tour", TourIcon], ["marks", BookmarkIcon], ["study", StudyIcon], ["settings", SettingsIcon]] as const).map(([id, I]) => (
        <button key={id} type="button" onClick={() => openTool(id)} className={cls}>
          <span className={tile}><I className="size-6" /></span> {T[id]}
        </button>
      ))}
    </div>
  );
}

/** A chapter's number inside a ring that fills as its lessons are done; a tick when all are. */
export function ChapterRing({ n, keys, locale }: { n: number; keys: string[]; locale: Locale }) {
  const { me } = useCourseMe();
  const done = me ? keys.filter((k) => me.lessons[k]?.done).length : 0;
  const c = 2 * Math.PI * 20;
  // A unit that isn't written yet has no lessons, and so none finished.
  if (keys.length && done === keys.length)
    return (
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-go text-white">
        <Check className="size-6" />
      </span>
    );
  return (
    <span className="relative grid size-12 shrink-0 place-items-center">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={24} cy={24} r={20} fill="none" strokeWidth={4} className="stroke-muted" />
        {done > 0 && <circle cx={24} cy={24} r={20} fill="none" strokeWidth={4} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - done / keys.length)} className="stroke-success" />}
      </svg>
      <span className="font-display text-lg font-bold">{formatNumber(n, locale)}</span>
    </span>
  );
}

/** "৩/২৯ পাঠ শেষ" once the progress is known, before that the plain count. */
export function ChapterCount({ keys, locale, plain, label }: { keys: string[]; locale: Locale; plain: string; label: string }) {
  const { me } = useCourseMe();
  const done = me ? keys.filter((k) => me.lessons[k]?.done).length : 0;
  return <>{done ? label.replace("{d}", formatNumber(done, locale)).replace("{t}", formatNumber(keys.length, locale)) : plain}</>;
}

/** The chapter page's main button: its first lesson, or the first one still to do, with the chapter's progress above. */
export function ChapterGo({ lessons, locale, labels }: { lessons: { key: string; href: string; title: string }[]; locale: Locale; labels: { start: string; continue: string; again: string; done: string } }) {
  const { me } = useCourseMe();
  const done = me ? lessons.filter((l) => me.lessons[l.key]?.done).length : 0;
  const next = lessons.find((l) => !me?.lessons[l.key]?.done);
  const to = next ?? lessons[0];
  return (
    <div className="mt-4 max-w-md">
      {done > 0 && (
        <div className="mb-3">
          <span className="block h-2 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-success" style={{ width: `${(done / lessons.length) * 100}%` }} />
          </span>
          <span className="mt-1.5 block text-[13px] text-muted-foreground">{labels.done.replace("{d}", formatNumber(done, locale)).replace("{t}", formatNumber(lessons.length, locale))}</span>
        </div>
      )}
      <Link href={to.href} className={GO} title={to.title}>
        <Play className="size-[18px] shrink-0" />
        <span className="truncate">{!next ? labels.again : done > 0 ? `${labels.continue}: ${to.title}` : labels.start}</span>
      </Link>
    </div>
  );
}

/** How many of these challenges the learner has passed; nothing for a visitor. */
export function ChallengeCount({ ids, text, locale }: { ids: string[]; text: string; locale: Locale }) {
  const { me } = useCourseMe();
  const n = me ? ids.filter((k) => me.challenges.includes(k)).length : 0;
  return n ? <>{text.replace("{n}", formatNumber(n, locale)).replace("{t}", formatNumber(ids.length, locale))}</> : <>{formatNumber(ids.length, locale)}</>;
}

/** A tick on the challenges the learner has passed. */
export function ChallengeTick({ id, label }: { id: string; label: string }) {
  const { me } = useCourseMe();
  if (!me?.challenges.includes(id)) return null;
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-go text-white" role="img" aria-label={label}>
      <Check className="size-4" />
    </span>
  );
}

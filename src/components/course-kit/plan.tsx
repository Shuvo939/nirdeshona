"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { AppList, GroupTitle } from "@/components/course-kit/app-list";
import { BookOpenCheck, CalendarDays, Check, ChevronDown, ClipboardCheck, Gauge, Languages, Loader2, Play, Plus, RotateCcw, Target } from "@/components/icons";
import Link from "@/components/ui/link";
import type { LearnerState } from "@/lib/course-kit/learner";
import { readKey } from "@/lib/course-kit/kit";
import type { PaperRow } from "@/lib/course-kit/papers";
import { AGAIN, doneToday, expected, gains, mistakesOf, routeOf, standings, todayOf, type Mistake, type Paper, type PlanFacts, type PlanRows, type Standing, type Task } from "@/lib/course-kit/plan";
import type { PlanCourse } from "@/lib/course-kit/plan-course";
import type { Slip } from "@/lib/course-kit/slips";
import { LEVEL, type SprintAsk } from "@/lib/course-kit/sprint";
import { dateText, formatNumber, type Locale } from "@/lib/i18n/config";
import { PLAN, type PlanText } from "@/lib/i18n/course-plan";
import { daysLeft, MINUTES } from "@/lib/ict/prefs";
import { isRight, type Answer } from "@/lib/ict/questions";
import { cn } from "@/lib/utils";

import { locksOf, useCourseMe, type IctAccess } from "./me";
import { useCoursePrefs } from "./prefs";
import { EnrolWall } from "./pro-gate";
import { Segments } from "./segments";
import { Running, SPRINT_T } from "./sprint";

const DAY = 86400_000;
const nowIs = () => Date.now();
const dhaka = (at: number) => new Date(at + 6 * 3600_000).toISOString().slice(0, 10);
const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition active:scale-95 disabled:opacity-60";
const chip = (on: boolean) => cn("inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition active:scale-95", on ? "border-foreground bg-foreground text-background" : "border-border bg-card");
const card = "rounded-3xl bg-card p-4 shadow-soft sm:p-5";

/** A course with what its learner has done in it. */
type Side = { c: PlanCourse; me: LearnerState; access: IctAccess | null; papers: Paper[] };
type Listed = Task & { course: string };
type Kept = { day: string; of: string; tasks: Listed[]; ticked: string[] };

/** Papers handed in. Of an exam made of practice sets only the written work counts here: the rest of it is in the sets' own results already. */
const marked = (rows: PaperRow[], c: PlanCourse): Paper[] => {
  const written = new Set(c.items.filter((i) => i.write).map((i) => i.id));
  return rows.filter((p) => !p.open).map((p) => ({ at: p.at, items: p.kind === "own" || p.kind === "mistakes" ? Object.fromEntries(Object.entries(p.items).filter(([id]) => written.has(id))) : p.items }));
};
async function ask<T>(url: string): Promise<T | null> {
  const r = await fetch(url, { cache: "no-store" }).catch(() => null);
  return r?.ok ? ((await r.json().catch(() => null)) as T | null) : null;
}

function readKept(key: string): Kept | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null") as Kept | null;
    return v && Array.isArray(v.tasks) && Array.isArray(v.ticked) ? v : null;
  } catch {
    return null;
  }
}
function keep(key: string, v: Kept) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private mode: the list is made again on the next visit */
  }
}

/** The learner's study plan: today, the way to the exam, the notebook of mistakes, and where they stand. */
export function PlanView({ course, pair, locale }: { course: PlanCourse; pair: PlanCourse | null; locale: Locale }) {
  const t = PLAN[locale];
  const { status, user } = useAccount();
  const { me, course: access, loading, failed } = useCourseMe();
  const { settings: s } = useCoursePrefs();
  const [papers, setPapers] = useState<Paper[] | null>(null);
  const [other, setOther] = useState<Side | null | undefined>(pair ? undefined : null);
  const [asks, setAsks] = useState<SprintAsk[] | null>(null);
  const uid = me?.enrolled ? me.user.id : null;

  useEffect(() => {
    if (!uid) return;
    let here = true;
    void ask<{ papers: PaperRow[] }>(`${course.api}/papers`).then((j) => here && setPapers(marked(j?.papers ?? [], course)));
    if (pair)
      void Promise.all([ask<LearnerState & { course?: IctAccess | null }>(`${pair.api}/me`), ask<{ papers: PaperRow[] }>(`${pair.api}/papers`)]).then(([m, p]) => here && setOther(m?.user && m.enrolled ? { c: pair, me: m, access: m.course ?? null, papers: marked(p?.papers ?? [], pair) } : null));
    return () => void (here = false);
  }, [uid, course, pair]);

  if (status === "loading" || loading || (user && !me && !failed)) return <p className={cn(card, "p-8 text-center text-[15px] text-muted-foreground")} role="status">{t.loading}</p>;
  if (user && !me) return <p className={cn(card, "p-8 text-center text-[15px]")} role="status">{t.net}</p>;
  if (!me?.enrolled) return <EnrolWall locale={locale} title={t.enrol} />;
  if (asks) return <LevelCheck asks={asks} units={course.units} locale={locale} close={() => setAsks(null)} again={setAsks} api={course.api} />;
  if (!papers || other === undefined) return <p className={cn(card, "p-8 text-center text-[15px] text-muted-foreground")} role="status">{t.loading}</p>;
  const sides: Side[] = [{ c: course, me: { ...me, prefs: { settings: s, marks: {} } }, access, papers }, ...(other ? [other] : [])];
  const ask0 = <AskLevel api={course.api} level={s.level} locale={locale} onAsks={setAsks} />;
  return (
    <Segments
      label={t.title}
      items={[
        { id: "today", label: t.tabs.today, panel: <Today sides={sides} level={s.level ? null : ask0} locale={locale} /> },
        { id: "route", label: t.tabs.route, panel: <RoutePanel side={sides[0]} locale={locale} /> },
        { id: "mistakes", label: t.tabs.mistakes, panel: <Notebook sides={sides} locale={locale} /> },
        { id: "marks", label: t.tabs.marks, panel: <Marks sides={sides} ask={ask0} locale={locale} /> },
      ]}
    />
  );
}

function factsOf({ c, me, access, papers }: Side, t: PlanText): PlanFacts {
  const locks = locksOf(me, access);
  return {
    units: c.units,
    items: c.items,
    rows: me.lessons as PlanRows,
    papers,
    level: me.prefs?.settings.level ?? null,
    at: { set: (slug) => `${c.base}/tests/${slug}`, models: c.models ? `${c.base}/tests#models` : null, words: c.words && { ...c.words, title: t.wordsFive } },
    names: { set: (x) => t.setOf.replace("{x}", x), model: t.modelTask },
    locked: (key, place) => (place === null ? locks.lessonLocked(key) : locks.setLocked(place)),
  };
}

/* ---- today ---- */

const KIND_ICON = { lesson: BookOpenCheck, weak: Target, mistake: RotateCcw, words: Languages, model: ClipboardCheck } as const;

function Today({ sides, level, locale }: { sides: Side[]; level: ReactNode; locale: Locale }) {
  const t = PLAN[locale];
  const n = (x: number) => formatNumber(x, locale);
  const { settings: s } = useCoursePrefs();
  const [now] = useState(nowIs);
  const day = dhaka(now);
  const where = `nd.plan.${sides[0].me.user.id}.${sides.map((x) => x.c.id).sort().join("-")}`;
  const made = useMemo(() => {
    const two = sides.length > 1;
    // Two papers share the day's time; a short day belongs to one of them, by turns.
    const turn = Math.floor(now / DAY) % 2;
    const sorted = [...sides].sort((a, b) => a.c.id.localeCompare(b.c.id));
    const today = two && s.minutes < 30 ? [sorted[turn]] : sorted;
    return today.flatMap((x, i): Listed[] => {
      const d = x.me.prefs?.settings.examDate;
      const left = d ? daysLeft(d, day) : null;
      return todayOf(factsOf(x, t), Math.round(s.minutes / today.length), left !== null && left >= 0 ? left : null, now, i).map((k) => ({ ...k, course: x.c.id }));
    });
    // Made once for a day: what is done on it doesn't change the list under the learner's hands.
  }, [sides, s.minutes, day, now, t]);
  const of = [s.minutes, ...sides.map((x) => x.me.prefs?.settings.examDate ?? "")].join();
  const [kept, setKept] = useState<Kept | null>(null);
  const [none, setNone] = useState(false);
  useEffect(() => {
    const had = readKept(where);
    const v = had?.day === day && had.of === of ? had : { day, of, tasks: made, ticked: had?.day === day ? had.ticked : [] };
    if (v !== had) keep(where, v);
    queueMicrotask(() => setKept(v));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [where, day, of]);
  if (!kept) return null;
  const save = (v: Kept) => (setKept(v), keep(where, v));
  const rowsOf = (id: string) => (sides.find((x) => x.c.id === id)?.me.lessons ?? {}) as PlanRows;
  const id = (x: Listed) => `${x.course}:${x.key}`;
  const done = (x: Listed) => kept.ticked.includes(id(x)) || doneToday(x, rowsOf(x.course), now);
  const ready = kept.tasks.filter(done).length;
  const more = () => {
    const have = new Set(kept.tasks.map(id));
    // With the whole day's choice before it, the first thing that isn't on the list.
    const next = sides.flatMap((x) => todayOf(factsOf(x, t), 400, null, now).map((k): Listed => ({ ...k, course: x.c.id }))).find((x) => !have.has(id(x)));
    if (!next) return setNone(true);
    save({ ...kept, tasks: [...kept.tasks, next] });
  };
  const minutes = kept.tasks.reduce((m, x) => m + x.minutes, 0);
  return (
    <div className="flex flex-col gap-6">
      {level}
      <section>
        <GroupTitle note={kept.tasks.length > 0 && t.doneOf.replace("{n}", n(kept.tasks.length)).replace("{d}", n(ready))}>{t.today}</GroupTitle>
        {sides.length > 1 && <p className="-mt-1 mb-3 text-sm text-muted-foreground">{t.bothText}</p>}
        {kept.tasks.length > 0 ? (
          <AppList>
            {kept.tasks.map((x) => {
              const Icon = KIND_ICON[x.kind];
              const ok = done(x);
              const byHand = x.kind === "words" || x.kind === "model";
              return (
                <li key={id(x)} data-task={x.kind} className="flex items-center border-b border-border">
                  <Link href={x.href} className="flex min-h-16 min-w-0 flex-1 items-center gap-3.5 py-3 pl-4 pr-2 transition-colors hover:bg-muted/50 active:bg-muted">
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", ok ? "bg-go text-white" : "bg-muted")}>{ok ? <Check className="size-[22px]" /> : <Icon className="size-[22px]" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-[15px] font-semibold leading-snug", ok && "text-muted-foreground")}>{x.title}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
                        {sides.length > 1 && `${sides.find((y) => y.c.id === x.course)?.c.name}, `}
                        {t.kinds[x.kind]}, {t.about.replace("{n}", n(x.minutes))}
                      </span>
                    </span>
                    {ok && <span className="sr-only">{t.ticked}</span>}
                  </Link>
                  {byHand && (
                    <button type="button" aria-pressed={ok} onClick={() => save({ ...kept, ticked: ok ? kept.ticked.filter((k) => k !== id(x)) : [...kept.ticked, id(x)] })} className={cn("mr-3 inline-flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-[13px] font-semibold", ok ? "text-muted-foreground" : "bg-muted")}>
                      {ok ? t.untick : t.tick}
                    </button>
                  )}
                </li>
              );
            })}
          </AppList>
        ) : (
          <p className={cn(card, "text-[15px]")}>{t.noMore}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
          <p className="min-w-0 flex-1 text-sm text-muted-foreground" role="status">{none ? t.noMore : ready === kept.tasks.length && ready > 0 ? t.allDone : t.about.replace("{n}", n(minutes))}</p>
          {ready === kept.tasks.length && !none && (
            <button type="button" onClick={more} className={cn(btn, "bg-muted")}><Plus className="size-4" /> {t.more}</button>
          )}
        </div>
      </section>
      <MinutesPick locale={locale} />
    </div>
  );
}

function MinutesPick({ locale }: { locale: Locale }) {
  const t = PLAN[locale];
  const { settings: s, set } = useCoursePrefs();
  return (
    <section className={card}>
      <h3 className="font-bold">{t.aDay}</h3>
      <div role="radiogroup" aria-label={t.aDay} className="mt-3 flex flex-wrap gap-2">
        {MINUTES.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={s.minutes === m} onClick={() => set({ minutes: m })} className={chip(s.minutes === m)}>{t.minutes.replace("{n}", formatNumber(m, locale))}</button>
        ))}
      </div>
    </section>
  );
}

/* ---- the way to the exam ---- */

const PHASE_TINT = { learn: "tint-blue", practise: "tint-amber", model: "tint-green" } as const;

function RoutePanel({ side: { c, me }, locale }: { side: Side; locale: Locale }) {
  const t = PLAN[locale];
  const n = (x: number) => formatNumber(x, locale);
  const { settings: s, set } = useCoursePrefs();
  const [now] = useState(nowIs);
  const [all, setAll] = useState(false);
  const day = dhaka(now);
  const left = s.examDate ? daysLeft(s.examDate, day) : null;
  const rows = me.lessons as PlanRows;
  const route = useMemo(() => (left !== null && left > 0 ? routeOf(c.units, rows, left, s.minutes) : null), [c.units, rows, left, s.minutes]);
  const after = (d: number) => dhaka(now + d * DAY);
  const on = (d: number) => dateText(`${after(d)}T00:00:00Z`, locale, { year: false, month: "short", zone: "utc" });
  const title = (u: number) => c.units.find((x) => x.n === u)?.title ?? "";
  const shown = route ? (all ? route.weeks : route.weeks.slice(0, 8)) : [];
  return (
    <div className="flex flex-col gap-6">
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-bold"><CalendarDays className="size-5" /> {left === null || left < 0 ? t.exam : left === 0 ? t.examToday : t.daysLeft.replace("{n}", n(left))}</h3>
          <input type="date" min={day} value={s.examDate ?? ""} onChange={(e) => set({ examDate: /^20\d\d-\d\d-\d\d$/.test(e.target.value) ? e.target.value : null })} aria-label={t.examDay} className="h-11 rounded-xl border border-border bg-background px-3 text-[15px] font-semibold" />
        </div>
        {(left === null || left < 0) && <p className="mt-2 text-sm text-muted-foreground">{left === null ? t.noDate : t.passed}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {[90, 60, 30].map((d) => (
            <button key={d} type="button" aria-pressed={left === d} onClick={() => set({ examDate: after(d) })} className={chip(left === d)}>{t.inDays.replace("{n}", n(d))}</button>
          ))}
          {s.examDate && <button type="button" onClick={() => set({ examDate: null })} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-muted-foreground underline underline-offset-4">{t.clear}</button>}
        </div>
      </section>
      <MinutesPick locale={locale} />
      {route && (
        <section>
          <p className="mb-3 px-1 text-[15px] leading-relaxed">
            {route.needs === 0 && route.parts.learn + route.parts.practise > 0 ? t.noLessons : route.fits ? t.fits.replace("{n}", n(s.minutes)) : route.needs ? t.tooLittle.replace("{n}", n(s.minutes)).replace("{m}", n(route.needs)) : t.last}
          </p>
          <ol className="overflow-hidden rounded-3xl bg-card shadow-soft">
            {shown.map((w, i) => (
              <li key={w.from} className="flex gap-3.5 border-b border-border px-4 py-3.5 last:border-b-0" aria-current={i === 0 ? "step" : undefined}>
                <span className={cn("mt-0.5 grid size-11 shrink-0 place-items-center rounded-2xl font-display text-lg font-bold", PHASE_TINT[w.phase])} aria-hidden>{n(i + 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <b className="text-[15px]"><span className="sr-only">{t.week.replace("{n}", n(i + 1))}: </span>{t.phases[w.phase]}</b>
                    <span className="text-[13px] text-muted-foreground">{on(w.from - 1)}{w.to > w.from && ` – ${on(w.to - 1)}`}</span>
                  </p>
                  {w.units.length > 0 && <p className="mt-0.5 text-sm leading-relaxed">{w.units.map(title).join(", ")}</p>}
                  {(w.phase !== "learn" || !w.units.length) && <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{t.phaseText[w.phase]}</p>}
                </div>
              </li>
            ))}
          </ol>
          {shown.length < route.weeks.length && (
            <button type="button" onClick={() => setAll(true)} className={cn(btn, "mt-3 w-full bg-muted")}>{t.allWeeks} <ChevronDown className="size-4" /></button>
          )}
          {route.over.length > 0 && <p className="mt-3 rounded-2xl bg-warning-soft px-4 py-3 text-sm leading-relaxed"><b>{t.over}:</b> {route.over.map(title).join(", ")}</p>}
        </section>
      )}
    </div>
  );
}

/* ---- the notebook of mistakes ---- */

type Entry = Mistake & { side: Side; title: string; english: boolean; href: string; slug: string | null };

function Notebook({ sides, locale }: { sides: Side[]; locale: Locale }) {
  const t = PLAN[locale];
  const [now] = useState(nowIs);
  const list = useMemo(
    () =>
      sides.flatMap((side): Entry[] => {
        const { c, me } = side;
        const sets = new Map(c.items.flatMap((i) => i.sets.map(([slug, key]) => [key, { name: i.name, slug }] as const)));
        const lessons = new Map(c.units.flatMap((u) => u.lessons.map((l) => [l.key, l] as const)));
        return mistakesOf(me.lessons as PlanRows, now).flatMap((m): Entry[] => {
          const s = sets.get(m.key);
          const l = lessons.get(m.key);
          if (s) return [{ ...m, side, title: `${s.name} ${Number(s.slug.slice(-2))}`, english: true, href: `${c.base}/tests/${s.slug}`, slug: s.slug }];
          return l ? [{ ...m, side, title: l.title, english: false, href: `${l.href}#do-check`, slug: null }] : [];
        });
      }),
    [sides, now],
  );
  const due = list.filter((m) => m.inDays <= 0);
  const later = list.filter((m) => m.inDays > 0);
  const rows = (x: Entry[]) => (
    <ul className="overflow-hidden rounded-3xl bg-card shadow-soft">
      {x.map((m) => <MistakeRow key={`${m.side.c.id}:${m.key}`} m={m} two={sides.length > 1} locale={locale} />)}
    </ul>
  );
  return (
    <div className="flex flex-col gap-6">
      <p className="px-1 text-[15px] leading-relaxed text-muted-foreground">{t.how}</p>
      {!list.length ? (
        <p className={cn(card, "p-8 text-center text-[15px]")}>{t.none}</p>
      ) : (
        <>
          <section>
            <GroupTitle note={due.length > 0 && formatNumber(due.length, locale)}>{t.due}</GroupTitle>
            {due.length ? rows(due) : <p className={cn(card, "text-[15px]")}>{t.noneDue}</p>}
          </section>
          {later.length > 0 && (
            <section>
              <GroupTitle note={formatNumber(later.length, locale)}>{t.later}</GroupTitle>
              {rows(later)}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function MistakeRow({ m, two, locale }: { m: Entry; two: boolean; locale: Locale }) {
  const t = PLAN[locale];
  const n = (x: number) => formatNumber(x, locale);
  const [open, setOpen] = useState(false);
  const [slips, setSlips] = useState<Slip[] | "busy" | "failed" | null>(null);
  const given = m.side.me.lessons[m.key]?.answers;
  const look = async () => {
    setOpen(!open);
    if (open || !m.slug || Array.isArray(slips) || slips === "busy") return;
    setSlips("busy");
    const r = await fetch(`${m.side.c.api}/sets`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ set: m.slug, given: (given ?? []).map((x) => String(x ?? "")), look: true }) }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as { slips: Slip[] } | null) : null;
    setSlips(j ? j.slips : "failed");
  };
  // What went wrong is known for the last time only; if that was all right, there is nothing to show.
  const canLook = !!m.slug && m.last.s < m.last.t && !!given?.length;
  return (
    <li className="border-b border-border px-4 py-3.5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-44 flex-1">
          <p className="text-[15px] font-semibold leading-snug" lang={m.english ? "en" : undefined}>{m.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
            <span>{two && `${m.side.c.name}, `}{!m.slug && `${t.check}, `}{t.was.replace("{s}", n(m.last.s)).replace("{t}", n(m.last.t))}{m.inDays > 0 && `, ${t.back.replace("{n}", n(m.inDays))}`}</span>
            <span className="inline-flex gap-1" role="img" aria-label={t.steps.replace("{n}", n(m.streak))}>{AGAIN.map((_, i) => <span key={i} className={cn("size-2 rounded-full", i < m.streak ? "bg-success" : "bg-muted-foreground/30")} />)}</span>
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1">
        {canLook && <button type="button" aria-expanded={open} onClick={() => void look()} className="inline-flex min-h-10 items-center rounded-full px-3 text-[13px] font-semibold underline underline-offset-4">{open ? t.hide : t.see}</button>}
        <Link href={m.href} className={cn("inline-flex min-h-10 items-center rounded-full px-4 text-[13px] font-semibold", m.inDays <= 0 ? "bg-go text-white" : "bg-muted")}>{t.redo}</Link>
        </div>
      </div>
      {open && (
        <div className="mt-3 border-t border-border pt-3 text-[15px] leading-relaxed" aria-live="polite">
          {slips === "busy" && <Loader2 className="size-5 animate-spin" />}
          {slips === "failed" && <p>{t.net}</p>}
          {Array.isArray(slips) && !slips.length && <p className="text-muted-foreground">{t.noSlips}</p>}
          {Array.isArray(slips) && slips.length > 0 && (
            <ol className="flex flex-col gap-4">
              {slips.map((x, i) => (
                <li key={i}>
                  {(x.before || x.after) && <p lang="en" className="text-muted-foreground">{x.before} <b className="text-foreground">{x.cue ? `(${x.cue}) ____` : "____"}</b> {x.after}</p>}
                  {!x.before && !x.after && x.cue && <p lang="en" className="font-semibold">{x.cue}</p>}
                  <p>{t.yours}: {x.given ? <span lang="en" className="font-semibold text-danger">{x.given}</span> : <span className="text-muted-foreground">{t.blank}</span>}</p>
                  <p>{t.right}: <b lang="en" className="text-success">{x.right || "∅"}</b></p>
                  {x.why && <p className="text-sm text-muted-foreground">{x.rule && <b className="text-foreground">{x.rule}: </b>}{x.why} {x.lesson && <Link href={lessonOf(m, x.lesson)} className="whitespace-nowrap font-semibold text-foreground underline underline-offset-4">{t.lesson}</Link>}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </li>
  );
}

/** A rule's lesson stands in the unit of its set. */
const lessonOf = (m: Entry, slug: string) => m.side.c.units.flatMap((u) => u.lessons).find((l) => l.href.endsWith(`/${slug}`))?.href ?? m.side.c.base;

/* ---- where the learner stands ---- */

function Marks({ sides, ask, locale }: { sides: Side[]; ask: ReactNode; locale: Locale }) {
  const t = PLAN[locale];
  const n = (x: number) => formatNumber(x, locale);
  const all = sides.map((side) => {
    const rows = side.me.lessons as PlanRows;
    const list = standings(side.c.items, rows, side.papers, side.me.prefs?.settings.level ?? null);
    return { side, rows, list, now: side.c.marks ? expected(list) : null, gain: side.c.marks ? gains(list, side.c.units, rows).slice(0, 4) : [] };
  });
  const level = sides[0].me.prefs?.settings.level ?? null;
  return (
    <div className="flex flex-col gap-6">
      {all.some((x) => x.side.c.marks) && (
        <div className={cn("grid gap-3", all.length > 1 && "sm:grid-cols-2")}>
          {all.map(({ side, list, now }) => (
            <section key={side.c.id} className={card}>
              <h3 className="text-sm font-semibold text-muted-foreground">{all.length > 1 ? `${side.c.name}, ` : ""}{t.now}</h3>
              {now ? (
                <>
                  <p className="mt-1 text-3xl font-bold tabular-nums">{t.range.replace("{a}", n(now.low)).replace("{b}", n(now.high))}</p>
                  <p className="text-[15px]">{t.outOf.replace("{n}", n(now.of))}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.known.replace("{n}", n(now.of)).replace("{p}", n(now.paper))}</p>
                </>
              ) : (
                <>
                  <p className="mt-1 text-lg font-bold">{t.notYet}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t.notYetText.replace("{n}", n(list.filter((x) => x.marks).length))}</p>
                </>
              )}
            </section>
          ))}
        </div>
      )}
      {ask}
      {all.map(({ side, gain }) =>
        gain.length ? (
          <section key={side.c.id}>
            <GroupTitle>{t.fastest}{all.length > 1 && `: ${side.c.name}`}</GroupTitle>
            <p className="-mt-1 mb-3 text-sm text-muted-foreground">{t.fastestText}</p>
            <AppList ordered>
              {gain.map((g) => {
                const unit = side.c.units.find((u) => u.n === g.item.unit);
                const lesson = unit?.lessons.find((l) => !side.me.lessons[l.key]?.done);
                return (
                  <li key={g.item.id} className="border-b border-border">
                    <Link href={lesson?.href ?? `${side.c.base}/tests#items`} className="flex min-h-16 items-center gap-3.5 px-4 py-3 transition-colors hover:bg-muted/50 active:bg-muted">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold leading-snug" lang="en">{g.item.name}</span>
                        <span className="mt-0.5 block text-[13px] text-muted-foreground">{t.lost.replace("{n}", n(Math.max(1, Math.round(g.lost)))).replace("{m}", n(Math.round(g.minutes / 5) * 5))}</span>
                      </span>
                      <span className="text-sm font-bold tabular-nums">{g.seen ? `${n(g.seen[0])}/${n(g.seen[1])}` : t.rate.replace("{p}", n(Math.round(g.rate! * 100)))}</span>
                    </Link>
                  </li>
                );
              })}
            </AppList>
          </section>
        ) : null,
      )}
      {all.map(({ side, list }) =>
        list.length ? (
          <section key={side.c.id}>
            <GroupTitle>{t.each}{all.length > 1 && `: ${side.c.name}`}</GroupTitle>
            <ul className="overflow-hidden rounded-3xl bg-card shadow-soft">
              {list.map((x) => <StandingRow key={x.item.id} x={x} t={t} n={n} />)}
            </ul>
          </section>
        ) : level ? (
          <LevelBars key={side.c.id} level={level} units={side.c.units} locale={locale} />
        ) : null,
      )}
    </div>
  );
}

function StandingRow({ x, t, n }: { x: Standing; t: PlanText; n: (x: number) => string }) {
  const from = x.from === "work" ? t.tries.replace("{n}", n(x.tries)) : x.from === "level" ? t.fromLevel : x.item.write ? t.writeHint : t.noWork;
  return (
    <li className="border-b border-border px-4 py-3 last:border-b-0">
      <p className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-[15px] font-semibold" lang="en">{x.item.name}</span>
        <span className="shrink-0 text-sm font-bold tabular-nums">{x.seen ? `${n(x.seen[0])}/${n(x.seen[1])}` : x.rate === null ? "—" : t.rate.replace("{p}", n(Math.round(x.rate * 100)))}</span>
      </p>
      <Bar rate={x.seen ? x.seen[0] / x.seen[1] : x.rate} />
      <p className="mt-1 text-[13px] text-muted-foreground">{t.worth.replace("{n}", n(x.item.worth))}, {from}</p>
    </li>
  );
}
const Bar = ({ rate }: { rate: number | null }) => (
  <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
    <span className="block h-full rounded-full bg-success" style={{ width: `${Math.round((rate ?? 0) * 100)}%` }} />
  </span>
);

/* ---- the level check ---- */

/** The offer of the level check, or when it was taken. */
function AskLevel({ api, level, locale, onAsks }: { api: string; level: { at: string } | null; locale: Locale; onAsks: (a: SprintAsk[]) => void }) {
  const t = PLAN[locale];
  const { start, busy, err } = useLevel(api, locale, onAsks);
  return (
    <section className={cn(card, "flex flex-wrap items-center gap-x-4 gap-y-3")} data-level>
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-muted"><Gauge className="size-6" /></span>
      <div className="min-w-52 flex-1">
        <h3 className="font-bold">{t.levelTitle}</h3>
        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{level ? t.levelAt.replace("{d}", dateText(level.at, locale)) : t.levelText}</p>
        {err && <p role="alert" className="mt-1 text-sm text-danger">{err}</p>}
      </div>
      <button type="button" onClick={start} disabled={busy} className={cn(btn, "max-sm:w-full", level ? "bg-muted" : "bg-go text-white")}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {level ? t.levelAgain : t.levelGo}
      </button>
    </section>
  );
}

function useLevel(api: string, locale: Locale, onAsks: (a: SprintAsk[]) => void) {
  const t = PLAN[locale];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const start = async () => {
    setBusy(true);
    setErr("");
    const r = await fetch(`${api}/sprint`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ n: LEVEL.n, level: true }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { asks?: SprintAsk[]; error?: string } | null;
    setBusy(false);
    if (r?.ok && j?.asks) onAsks(j.asks);
    else setErr(j?.error === "few" ? t.levelFew : SPRINT_T[locale].failed);
  };
  return { start: () => void start(), busy, err };
}

/** The check itself, then its result chapter by chapter. Nothing but the count of each chapter is kept. */
function LevelCheck({ asks, units, api, locale, close, again }: { asks: SprintAsk[]; units: PlanCourse["units"]; api: string; locale: Locale; close: () => void; again: (a: SprintAsk[]) => void }) {
  const t = PLAN[locale];
  const n = (x: number) => formatNumber(x, locale);
  const { set } = useCoursePrefs();
  const [level, setLevel] = useState<{ at: string; by: Record<string, [number, number]> } | null>(null);
  const { start, busy } = useLevel(api, locale, (a) => (setLevel(null), again(a)));
  const end = (given: (Answer | null)[]) => {
    const by: Record<string, [number, number]> = {};
    asks.forEach((a, i) => {
      const u = String(readKey(a.lesson)?.n ?? "");
      const g = given[i];
      const had = (by[u] ??= [0, 0]);
      had[1]++;
      if (g && isRight(a.q, g)) had[0]++;
    });
    const made = { at: new Date(nowIs()).toISOString(), by };
    setLevel(made);
    // Left at once, without an answer: that says nothing about anybody.
    if (given.some(Boolean)) set({ level: made });
  };
  const seconds = Math.round((LEVEL.minutes * 60 * asks.length) / LEVEL.n);
  const sum = Object.values(level?.by ?? {}).reduce((m, [a, b]) => [m[0] + a, m[1] + b], [0, 0]);
  return (
    <div className="flex flex-col gap-5">
      {level && (
        <>
          <section role="status" className={cn(card, "text-center")}>
            <h2 className="text-lg font-bold">{t.levelDone}</h2>
            <p className="mt-1 text-[15px]">{t.levelSum.replace("{n}", n(sum[1])).replace("{r}", n(sum[0]))}</p>
            <button type="button" onClick={close} className={cn(btn, "mt-3 bg-go text-white")}>{t.levelNext}</button>
          </section>
          <LevelBars level={level} units={units} locale={locale} />
        </>
      )}
      {/* The round stays under its result: what went wrong, with the reasons. */}
      <Running round={{ asks, seconds }} t={SPRINT_T[locale]} locale={locale} kitId="level" busy={busy} again={start} change={close} onEnd={end} />
    </div>
  );
}

function LevelBars({ level, units, locale }: { level: { by: Record<string, [number, number]> }; units: PlanCourse["units"]; locale: Locale }) {
  const n = (x: number) => formatNumber(x, locale);
  return (
    <ul className="overflow-hidden rounded-3xl bg-card shadow-soft">
      {units.filter((u) => level.by[String(u.n)]).map((u) => {
        const [right, of] = level.by[String(u.n)];
        return (
          <li key={u.n} className="border-b border-border px-4 py-3 last:border-b-0">
            <p className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate text-[15px] font-semibold">{u.title}</span><span className="shrink-0 text-sm font-bold tabular-nums">{n(right)}/{n(of)}</span></p>
            <Bar rate={of ? right / of : null} />
          </li>
        );
      })}
    </ul>
  );
}

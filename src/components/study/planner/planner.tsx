"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

import { checkAction, moveItemAction } from "@/app/actions/study-planner";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Flame, Plus, Sparkles, Target } from "@/components/icons";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { duration, plannerText } from "@/lib/i18n/planner";
import { itemsOn, missedItems, type Board, type PlanItem } from "@/lib/study/plan-items";
import type { OldRoutine, Plan, PlannerChoices } from "@/lib/study/planner";
import { addDays, weekOf } from "@/lib/study/planner-rules";
import { cn, href } from "@/lib/utils";

import { useToolNav } from "../kit/nav";
import { AutoSheet } from "./auto-sheet";
import { FocusTimer, type FocusFor } from "./focus";
import { MissedCard } from "./missed";
import { at, card, dayLabel, digits, ItemRow, main, quiet, weekdayOf } from "./parts";
import { ExamsCard, FilesCard, GoalCard, RemindCard, type ExamRow } from "./side";
import { TaskSheet, type Draft } from "./task-sheet";

type View = "day" | "week" | "month";
const VIEW_KEY = "nd.planner.view";
const monthStart = (day: string) => `${day.slice(0, 7)}-01`;
const shiftMonth = (day: string, n: number) => {
  const d = new Date(`${monthStart(day)}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
};
/** The whole weeks a month touches. */
function monthDays(day: string): string[] {
  const first = weekOf(monthStart(day))[0].day;
  const last = addDays(shiftMonth(day, 1), -1);
  const out: string[] = [];
  for (let d = first; d <= last || out.length % 7; d = addDays(d, 1)) out.push(d);
  return out;
}

export type PlannerProps = {
  lang: Locale;
  today: { day: string; minute: number };
  /** The day asked for in the address, and the days that are loaded. */
  start: string;
  range: { from: string; to: string };
  board: Board & { focus: { day: string; seconds: number }[] };
  plan: Plan;
  daysLeft: number | null;
  streak: number;
  exams: ExamRow[];
  old: OldRoutine[];
  /** The guest's example: everything can be looked at, changing asks them to log in. */
  sample?: boolean;
};

export function Planner({ lang, today, start, range, board, plan, daysLeft, streak, exams, old, sample }: PlannerProps) {
  const T = plannerText(lang);
  const router = useToolNav();
  const [, begin] = useTransition();
  const [view, setView] = useState<View>("day");
  const [day, setDay] = useState(start);
  const [ticks, setTicks] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [draft, setDraft] = useState<Draft | null>(null);
  const [auto, setAuto] = useState(false);
  const [moving, setMoving] = useState<PlanItem | null>(null);
  const [wanted, setWanted] = useState<FocusFor | null>(null);
  const [choices, setChoices] = useState<PlannerChoices | null>(null);
  const [over, setOver] = useState<string | null>(null); // the day a dragged item is above
  const [error, setError] = useState<string | null>(null);
  const n = (v: number | string) => digits(v, lang);

  useEffect(() => {
    const v = localStorage.getItem(VIEW_KEY);
    if (v === "week" || v === "month") queueMicrotask(() => setView(v));
  }, []);
  const look = (v: View) => {
    setView(v);
    localStorage.setItem(VIEW_KEY, v);
  };
  const login = useCallback(() => openLogin(), []);
  const refresh = useCallback(() => begin(() => router.refresh()), [router]);
  const mayChange = () => {
    if (sample) login();
    return !sample;
  };

  /** Another day; the server brings its month when it isn't here yet. */
  function go(to: string) {
    setDay(to);
    const days = view === "month" ? monthDays(to) : weekOf(to).map((d) => d.day);
    if (!sample && (days[0] < range.from || days[days.length - 1] > range.to)) begin(() => router.replace(`${href(lang, "/study/planner")}?d=${to}`, { scroll: false }));
  }

  const items = useCallback((d: string) => itemsOn(board, d).map((i) => (ticks.has(i.key) ? { ...i, done: ticks.get(i.key)!, auto: false } : i)), [board, ticks]);
  const source = useMemo(() => new Map(board.tasks.map((t) => [t.id, t.source])), [board.tasks]);
  const fromOf = (i: PlanItem) => (i.kind === "task" && source.get(i.id) !== "self" ? (source.get(i.id) as "coach" | "moved") : undefined);

  function toggle(i: PlanItem) {
    if (!mayChange() || i.kind === "past") return;
    const done = !i.done;
    setError(null);
    setTicks((m) => new Map(m).set(i.key, done));
    begin(async () => {
      const r = await checkAction({ kind: i.kind as "session" | "task", id: i.id }, i.day, done).catch(() => ({ error: "failed" as string | undefined }));
      if (r.error) {
        setTicks((m) => new Map(m).set(i.key, !done));
        setError(T.errors[r.error] ?? T.errors.failed);
      } else router.refresh();
    });
  }
  function move(i: PlanItem, to: string) {
    setOver(null);
    setMoving(null);
    if (!mayChange() || i.kind === "past" || i.day === to) return;
    setError(null);
    begin(async () => {
      const r = await moveItemAction({ kind: i.kind as "session" | "task", id: i.id }, { weekday: weekdayOf(to), day: to, startMin: i.startMin }).catch(() => ({ error: "failed" as string | undefined }));
      if (r.error) setError(T.errors[r.error] ?? T.errors.failed);
      else {
        toast(dayLabel(to, lang, { weekday: "long", day: "numeric", month: "long" }));
        router.refresh();
      }
    });
  }
  const add = (d: string) => mayChange() && setDraft({ item: null, day: d });
  const open = (i: PlanItem) => mayChange() && i.kind !== "past" && setDraft({ item: i, day: i.day });
  const timer = (i: PlanItem) => setWanted({ ref: { kind: i.kind as "session" | "task", id: i.id }, title: i.title, minutes: i.minutes });

  const week = weekOf(day);
  const thisWeek = weekOf(today.day);
  const due = thisWeek.filter((d) => d.day <= today.day).flatMap((d) => items(d.day));
  const planned = thisWeek.flatMap((d) => items(d.day)).reduce((a, i) => a + i.minutes, 0);
  const studied = board.focus.filter((f) => f.day >= thisWeek[0].day && f.day <= today.day).reduce((a, f) => a + f.seconds, 0);
  const missed = sample ? [] : missedItems(board, today.day, plan.missedUntil).filter((i) => !ticks.get(i.key));
  const empty = !board.sessions.length && !board.tasks.length && !old.length;
  const can = (d: string) => d <= today.day && d >= addDays(today.day, -31);
  const row = (i: PlanItem) => <ItemRow key={i.key} item={i} lang={lang} canTick={i.kind === "task" || can(i.day)} onToggle={toggle} onOpen={open} onTimer={i.day === today.day && i.activity === "read" ? timer : undefined} from={fromOf(i)} />;

  const step = view === "month" ? (k: number) => go(shiftMonth(day, k)) : (k: number) => go(addDays(day, view === "week" ? k * 7 : k));
  const heading =
    view === "month"
      ? dayLabel(day, lang, { month: "long", year: "numeric" })
      : view === "week"
        ? `${dayLabel(week[0].day, lang, { day: "numeric", month: "short" })} – ${dayLabel(week[6].day, lang, { day: "numeric", month: "short" })}`
        : dayLabel(day, lang, { weekday: "long", day: "numeric", month: "long" });

  const autoCard = (
    <section className={card}>
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <Sparkles className="size-5" /> {empty ? T.emptyTitle : T.auto.title}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{empty ? T.emptyText : T.auto.text}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => mayChange() && setAuto(true)} className={empty ? main : quiet} data-auto-routine>
          {T.auto.button}
        </button>
        {empty && (
          <button type="button" onClick={() => add(today.day)} className={quiet}>
            {T.emptyOwn}
          </button>
        )}
      </div>
    </section>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-4">
        {empty && autoCard}
        {missed.length > 0 && <MissedCard lang={lang} missed={missed} board={board} today={today.day} minute={today.minute} onSaved={refresh} />}
        {!empty && (
          <section className={card} data-plan-view={view}>
            <div className="flex flex-wrap items-center gap-2">
              <div role="tablist" className="flex rounded-full bg-muted p-1 max-sm:w-full">
                {(["day", "week", "month"] as const).map((v) => (
                  <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => look(v)} className={cn("h-10 flex-1 rounded-full px-5 text-sm font-semibold", view === v ? "bg-card shadow-soft" : "text-muted-foreground")}>
                    {T.views[v]}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => add(view === "month" ? monthStart(day) : day)} className={`${main} ml-auto min-h-11 px-4 max-sm:hidden`} data-add-task>
                <Plus className="size-4" /> {T.add}
              </button>
            </div>

            <div className="mt-3 flex items-center gap-1">
              <button type="button" onClick={() => step(-1)} aria-label={T.back} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted">
                <ChevronLeft className="size-5" />
              </button>
              <h2 className="min-w-0 flex-1 text-center text-base font-semibold" aria-live="polite">
                {heading}
              </h2>
              <button type="button" onClick={() => step(1)} aria-label={T.next} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted">
                <ChevronRight className="size-5" />
              </button>
              {day !== today.day && (
                <button type="button" onClick={() => go(today.day)} className={quiet}>
                  {T.today}
                </button>
              )}
            </div>

            {view === "day" && (
              <>
                <div className="mt-2 grid grid-cols-7 gap-1">
                  {week.map((d) => {
                    const list = items(d.day);
                    const ok = list.length > 0 && list.every((i) => i.done);
                    return (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => go(d.day)}
                        aria-current={d.day === day ? "date" : undefined}
                        className={cn("flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs", d.day === day ? "bg-foreground text-background" : "hover:bg-muted", d.day === today.day && d.day !== day && "ring-1 ring-foreground/30")}
                      >
                        <span className={d.day === day ? "" : "text-muted-foreground"}>{T.dayShort[d.weekday]}</span>
                        <span className="text-base font-semibold tabular-nums">{n(Number(d.day.slice(8)))}</span>
                        <span className="grid h-3 place-items-center" aria-hidden>
                          {ok ? <Check className="size-3" /> : list.length > 0 ? <span className="size-1.5 rounded-full bg-current" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <ul className="mt-3 flex flex-col gap-2" data-day={day}>
                  {items(day).map(row)}
                  {items(day).length === 0 && <li className="rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">{day === today.day ? T.noneToday : T.none}</li>}
                </ul>
              </>
            )}

            {view === "week" && (
              <>
                {/* Phones: one day under another, with a button to move. Computers: seven columns, drag to move. */}
                <div className="mt-3 flex flex-col gap-4 lg:hidden">
                  {week.map((d) => (
                    <section key={d.day} data-day={d.day}>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={cn("text-sm font-semibold", d.day === today.day && "underline underline-offset-4")}>{dayLabel(d.day, lang, { weekday: "long", day: "numeric", month: "long" })}</h3>
                        <button type="button" onClick={() => add(d.day)} aria-label={T.addHere.replace("{d}", T.days[d.weekday])} className="grid size-11 place-items-center rounded-full hover:bg-muted">
                          <Plus className="size-5" />
                        </button>
                      </div>
                      <ul className="flex flex-col gap-2">{items(d.day).map(row)}</ul>
                      {items(d.day).length === 0 && <p className="text-sm text-muted-foreground">{T.none}</p>}
                    </section>
                  ))}
                </div>
                <div className="mt-3 hidden grid-cols-7 gap-1.5 lg:grid">
                  {week.map((d) => (
                    <section
                      key={d.day}
                      data-day={d.day}
                      onDragOver={(e) => (e.preventDefault(), over !== d.day && setOver(d.day))}
                      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        const i = week.flatMap((x) => items(x.day)).find((x) => x.key === e.dataTransfer.getData("text/plain"));
                        if (i) move(i, d.day);
                        else setOver(null);
                      }}
                      className={cn("flex min-h-72 min-w-0 flex-col gap-1.5 rounded-2xl p-1.5", over === d.day ? "bg-foreground/10" : "bg-muted/60")}
                    >
                      <h3 className={cn("rounded-xl px-1 py-1.5 text-center text-xs font-semibold", d.day === today.day && "bg-foreground text-background")}>
                        {T.dayShort[d.weekday]} {n(Number(d.day.slice(8)))}
                      </h3>
                      {items(d.day).map((i) => (
                        <button
                          key={i.key}
                          type="button"
                          draggable={i.kind !== "past" && !sample}
                          onDragStart={(e) => e.dataTransfer.setData("text/plain", i.key)}
                          onClick={() => open(i)}
                          className={cn("w-full cursor-grab rounded-xl p-2 text-left text-xs shadow-soft active:cursor-grabbing", i.done ? "bg-success-soft" : "bg-card hover:ring-1 hover:ring-foreground/20")}
                        >
                          <span className="flex items-center gap-1 tabular-nums text-muted-foreground">
                            {i.done && <Check className="size-3 text-success" />} {i.startMin === null ? T.anytime : at(i.startMin, lang)}
                          </span>
                          <span className="mt-0.5 line-clamp-3 break-words font-semibold leading-snug">{i.title}</span>
                        </button>
                      ))}
                      <button type="button" onClick={() => add(d.day)} aria-label={T.addHere.replace("{d}", T.days[d.weekday])} className="mt-auto grid h-9 place-items-center rounded-xl text-muted-foreground hover:bg-card hover:text-foreground">
                        <Plus className="size-4" />
                      </button>
                    </section>
                  ))}
                </div>
                <p className="mt-2 hidden text-xs text-muted-foreground lg:block">{T.dragHint}</p>
              </>
            )}

            {view === "month" && (
              <div className="mt-2">
                <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
                  {week.map((d) => (
                    <span key={d.weekday} className="py-1">
                      {T.dayShort[d.weekday]}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {monthDays(day).map((d) => {
                    const list = items(d);
                    const done = list.filter((i) => i.done).length;
                    const inside = d.slice(0, 7) === day.slice(0, 7);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => (go(d), look("day"))}
                        aria-label={`${dayLabel(d, lang)}: ${n(done)}/${n(list.length)}`}
                        className={cn("flex min-h-14 min-w-0 flex-col items-center justify-center rounded-2xl text-sm sm:min-h-16", !inside && "opacity-40", d === today.day ? "bg-foreground text-background" : list.length && done === list.length ? "bg-success-soft" : "bg-muted/60 hover:bg-muted")}
                      >
                        <span className="font-semibold tabular-nums">{n(Number(d.slice(8)))}</span>
                        {list.length > 0 && (
                          <span className={cn("text-[11px] tabular-nums", d === today.day ? "" : "text-muted-foreground")}>
                            {n(done)}/{n(list.length)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                {error}
              </p>
            )}
          </section>
        )}
        {!empty && (
          <section className={card}>
            <dl className="grid grid-cols-3 divide-x divide-border text-center">
              {[
                { icon: Check, label: T.stats.done, v: T.stats.of.replace("{d}", n(due.filter((i) => i.done).length)).replace("{t}", n(due.length)) },
                { icon: Flame, label: T.stats.streak, v: T.stats.streakDays.replace("{n}", n(streak)) },
                { icon: Clock, label: T.stats.studied, v: duration(Math.floor(studied / 60), lang), hint: T.stats.planned.replace("{h}", duration(planned, lang)) },
              ].map((x) => (
                <div key={x.label} className="min-w-0 px-2">
                  <dt className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
                    <x.icon className="size-4 shrink-0" /> {x.label}
                  </dt>
                  <dd className="mt-1 text-sm font-bold leading-snug tabular-nums sm:text-lg">{x.v}</dd>
                  {x.hint && <dd className="text-xs text-muted-foreground">{x.hint}</dd>}
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <GoalCard lang={lang} title={plan.title} date={plan.targetDate} left={daysLeft} onSaved={refresh} off={sample ? login : undefined} />
        <FocusTimer lang={lang} today={today.day} wanted={wanted} onTaken={() => setWanted(null)} onSaved={refresh} off={sample ? login : undefined} />
        {!empty && autoCard}
        <Link href={href(lang, "/study/coach")} className={`${card} flex items-center gap-3 hover:bg-muted/40`}>
          <Target className="size-5 shrink-0" />
          <span className="min-w-0 flex-1 text-sm">
            <span className="block font-semibold">{T.coachLink.title}</span>
            <span className="block text-muted-foreground">{T.coachLink.text}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
        </Link>
        {!sample && !empty && <RemindCard lang={lang} value={plan.remindMin} />}
        {(exams.length > 0 || !sample) && <ExamsCard lang={lang} exams={exams} />}
        {!sample && !empty && <FilesCard lang={lang} sessions={board.sessions} old={old} onSaved={refresh} />}
      </div>

      {!empty && (
        <div className="sticky bottom-[calc(var(--tab-bar,4.25rem)+env(safe-area-inset-bottom))] z-10 sm:hidden">
          <button type="button" onClick={() => add(day)} className={`${main} w-full shadow-float`} data-add-task>
            <Plus className="size-5" /> {T.add}
          </button>
        </div>
      )}

      {draft && <TaskSheet key={draft.item?.key ?? "new"} lang={lang} draft={draft} choices={choices} onChoices={setChoices} onClose={() => setDraft(null)} onSaved={refresh} onMove={(i) => (setDraft(null), setMoving(i))} />}
      {auto && <AutoSheet lang={lang} setup={plan.setup} now={board.sessions.map((s) => ({ subject: s.subject, minutes: s.minutes }))} choices={choices} onChoices={setChoices} onClose={() => setAuto(false)} onSaved={refresh} />}
      <Overlay open={moving !== null} onClose={() => setMoving(null)} side="bottom" title={T.moveTitle} closeLabel={T.close} z={70}>
        {moving && (
          <div className="p-4 sm:p-5">
            {moving.kind === "session" && <p className="mb-3 text-sm text-muted-foreground">{T.moveHint}</p>}
            <ul className="flex flex-col gap-1">
              {(moving.kind === "session" ? weekOf(moving.day).map((d) => d.day) : Array.from({ length: 14 }, (_, k) => addDays(today.day, k))).map((d) => (
                <li key={d}>
                  <button type="button" disabled={d === moving.day} onClick={() => move(moving, d)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-semibold hover:bg-muted disabled:opacity-40">
                    <CalendarDays className="size-5 text-muted-foreground" />
                    {moving.kind === "session" ? T.days[weekdayOf(d)] : dayLabel(d, lang, { weekday: "long", day: "numeric", month: "long" })}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Overlay>
    </div>
  );
}

"use client";

import { CalendarDays, CalendarPlus, Check, Clock, Flame, Pencil, Plus, Sparkles, Target, Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";

import { autoRoutineAction, checkAction, deleteSessionAction, saveSessionAction, savePlanAction } from "@/app/actions/study-planner";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import type { getDict } from "@/lib/i18n/dict";
import { hm, parseHm, WEEK_ORDER } from "@/lib/study/planner-rules";
import { cn } from "@/lib/utils";

type L = ReturnType<typeof getDict>["study"]["planner"];
type Session = { id: string; weekday: number; startMin: number; minutes: number; subject: string; note: string | null };
type Exam = { id: string; href: string; title: string; when: string; kind: "slot" | "registered" | "open" };

const field = "h-11 w-full rounded-xl border border-border bg-card px-3 text-[0.95rem] outline-none focus:border-foreground";
const btn = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-60";
const btnGhost = "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted";
const LENGTHS = [15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 120, 150, 180];

export function Planner({
  L,
  lang,
  today,
  todayLabel,
  week,
  plan,
  daysLeft,
  sessions,
  checks,
  streak,
  exams,
}: {
  L: L;
  lang: "bn" | "en";
  today: { day: string; weekday: number };
  todayLabel: string;
  week: { day: string; weekday: number }[];
  plan: { title: string | null; targetDate: string | null };
  daysLeft: number | null;
  sessions: Session[];
  checks: string[];
  streak: number;
  exams: Exam[];
}) {
  const router = useRouter();
  const [, start] = useTransition();
  const [done, setDone] = useState(() => new Set(checks));
  const [editing, setEditing] = useState<Session | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const n = (v: number | string) => (lang === "bn" ? String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(v));
  const errText = (e?: string) => (e && e in L.errors ? L.errors[e as keyof L["errors"]] : L.errors.failed);

  const todays = sessions.filter((s) => s.weekday === today.weekday);
  const pastDays = new Map(week.filter((w) => w.day <= today.day).map((w) => [w.weekday, w.day]));
  const dueThisWeek = sessions.filter((s) => pastDays.has(s.weekday));
  const doneThisWeek = dueThisWeek.filter((s) => done.has(`${s.id}|${pastDays.get(s.weekday)}`)).length;
  const weekMinutes = sessions.reduce((a, s) => a + s.minutes, 0);

  function toggle(s: Session, day: string) {
    const key = `${s.id}|${day}`;
    const on = !done.has(key);
    setDone((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
    start(async () => {
      const r = await checkAction(s.id, day, on).catch(() => ({ error: "failed" }));
      if (r.error) {
        setDone((prev) => {
          const next = new Set(prev);
          if (on) next.delete(key);
          else next.add(key);
          return next;
        });
        setError(errText(r.error));
      }
    });
  }

  const countdown =
    daysLeft === null ? null : daysLeft > 0 ? L.left.replace("{n}", n(daysLeft)) : daysLeft === 0 ? L.leftToday : L.passed;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-10 lg:grid-cols-3">
      <div className="min-w-0 space-y-6 lg:col-span-2">
        {/* Today */}
        <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">{L.today.replace("{d}", todayLabel)}</h2>
              {plan.title && <p className="mt-0.5 text-sm text-muted-foreground">{plan.title}</p>}
            </div>
            {countdown && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 text-sm font-semibold text-background">
                <Target className="size-4" /> {countdown}
              </span>
            )}
          </div>

          <dl className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { icon: Check, label: L.week, v: L.weekDone.replace("{d}", n(doneThisWeek)).replace("{t}", n(dueThisWeek.length)) },
              { icon: Flame, label: L.streak, v: n(streak) },
              { icon: Clock, label: L.planned, v: L.hours.replace("{h}", n(Math.round((weekMinutes / 60) * 10) / 10)) },
            ].map((x) => (
              <div key={x.label} className="min-w-0 rounded-2xl bg-muted/60 p-3">
                <dt className="flex items-start gap-1.5 text-xs leading-snug text-muted-foreground">
                  <x.icon className="mt-px size-3.5 shrink-0" /> <span className="min-w-0">{x.label}</span>
                </dt>
                <dd className="mt-1 truncate text-base font-bold tabular-nums sm:text-xl">{x.v}</dd>
              </div>
            ))}
          </dl>

          <ul className="mt-5 flex flex-col gap-2">
            {todays.length === 0 && <li className="rounded-2xl bg-muted/40 p-4 text-sm text-muted-foreground">{sessions.length ? L.todayNone : L.routineEmpty}</li>}
            {todays.map((s) => {
              const on = done.has(`${s.id}|${today.day}`);
              return (
                <li key={s.id} className={cn("flex items-center gap-3 rounded-2xl border p-3", on ? "border-transparent bg-success-soft" : "border-border")}>
                  <button
                    type="button"
                    onClick={() => toggle(s, today.day)}
                    aria-pressed={on}
                    aria-label={on ? L.undo : L.markDone}
                    title={on ? L.undo : L.markDone}
                    className={cn("grid size-11 shrink-0 place-items-center rounded-full border-2 transition", on ? "border-success bg-success text-white" : "border-border hover:border-foreground")}
                  >
                    {on && <Check className="size-5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cn("break-words font-semibold", on && "text-muted-foreground line-through")}>{s.subject}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {n(hm(s.startMin))}–{n(hm(s.startMin + s.minutes))} · {L.min.replace("{n}", n(s.minutes))}
                      {s.note ? ` · ${s.note}` : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          )}
        </section>

        {/* Week */}
        <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{L.routine}</h2>
            <button type="button" onClick={() => setEditing("new")} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted">
              <Plus className="size-4" /> {L.add}
            </button>
          </div>
          <ol className="mt-4 divide-y divide-border">
            {week.map((w) => {
              const list = sessions.filter((s) => s.weekday === w.weekday);
              const isToday = w.day === today.day;
              return (
                <li key={w.weekday} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:gap-4">
                  <p className={cn("w-28 shrink-0 pt-1.5 text-sm font-semibold", isToday ? "text-foreground" : "text-muted-foreground")}>
                    {L.dayNames[w.weekday]}
                    {isToday && <span className="ml-1.5 inline-block size-2 rounded-full bg-accent align-middle" aria-hidden />}
                  </p>
                  <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                    {list.length === 0 && <span className="pt-1.5 text-sm text-muted-foreground">—</span>}
                    {list.map((s) => {
                      const ticked = w.day <= today.day && done.has(`${s.id}|${w.day}`);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setEditing(s)}
                          className={cn("inline-flex max-w-full items-center gap-1.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted", ticked ? "bg-success-soft" : "bg-muted/60")}
                        >
                          {ticked ? <Check className="size-3.5 shrink-0 text-success" /> : <Pencil className="size-3.5 shrink-0 text-muted-foreground" />}
                          <span className="shrink-0 tabular-nums text-muted-foreground">{n(hm(s.startMin))}</span>
                          <span className="min-w-0 truncate font-medium">{s.subject}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <aside className="min-w-0 space-y-6">
        <GoalCard L={L} plan={plan} onSaved={() => router.refresh()} />

        <section className="rounded-3xl bg-card p-6 shadow-soft">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarDays className="size-4" /> {L.exams}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{L.examsText}</p>
          <ul className="mt-3 flex flex-col gap-1">
            {exams.length === 0 && <li className="text-sm text-muted-foreground">{L.examsNone}</li>}
            {exams.map((e) => (
              <li key={e.id}>
                <Link href={e.href} className="block rounded-2xl p-2.5 hover:bg-muted">
                  <span className="block break-words text-sm font-semibold">{e.title}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    <span>{e.when}</span>
                    <span className={cn("rounded-full px-2 py-0.5", e.kind === "open" ? "bg-muted" : "bg-foreground text-background")}>{L.kinds[e.kind]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <AutoCard L={L} hasRoutine={sessions.length > 0} onDone={() => router.refresh()} errText={errText} />

        <section className="rounded-3xl bg-card p-6 shadow-soft">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarPlus className="size-4" /> {L.calendar}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{L.calendarText}</p>
          <a href={`/api/study/calendar?lang=${lang}`} download className={cn(btnGhost, "mt-4 w-full")}>
            <CalendarPlus className="size-4" /> .ics
          </a>
        </section>
      </aside>

      <SessionDialog
        L={L}
        n={n}
        session={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          router.refresh();
        }}
        errText={errText}
        defaultDay={today.weekday}
      />
    </div>
  );
}

function GoalCard({ L, plan, onSaved }: { L: L; plan: { title: string | null; targetDate: string | null }; onSaved: () => void }) {
  const [title, setTitle] = useState(plan.title ?? "");
  const [date, setDate] = useState(plan.targetDate ?? "");
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  function submit(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await savePlanAction({ title, targetDate: date }).catch(() => ({ error: "failed" }));
      setState(r.error ? "error" : "saved");
      if (!r.error) onSaved();
    });
  }
  return (
    <section className="rounded-3xl bg-card p-6 shadow-soft">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Target className="size-4" /> {L.goal}
      </h2>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium">{L.goalTitle}</span>
          <input className={field} value={title} maxLength={80} placeholder={L.goalTitlePh} onChange={(e) => (setTitle(e.target.value), setState("idle"))} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">{L.goalDate}</span>
          <input type="date" className={field} value={date} onChange={(e) => (setDate(e.target.value), setState("idle"))} />
        </label>
        <p className="text-xs text-muted-foreground">{L.goalHint}</p>
        <div className="flex items-center gap-3">
          <button className={btn} disabled={pending}>
            {L.goalSave}
          </button>
          <span role="status" className={cn("text-sm", state === "error" ? "text-danger" : "text-success")}>
            {state === "saved" ? L.saved : state === "error" ? L.errors.failed : ""}
          </span>
        </div>
      </form>
    </section>
  );
}

function AutoCard({ L, hasRoutine, onDone, errText }: { L: L; hasRoutine: boolean; onDone: () => void; errText: (e?: string) => string }) {
  const [subjects, setSubjects] = useState("");
  const [days, setDays] = useState<number[]>([6, 0, 1, 2, 3, 4]);
  const [startAt, setStartAt] = useState("16:00");
  const [minutes, setMinutes] = useState(45);
  const [perDay, setPerDay] = useState(2);
  const [breakMin, setBreakMin] = useState(15);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function run() {
    setError(null);
    start(async () => {
      const r = await autoRoutineAction({
        subjects: subjects.split(/\n|,/).map((s) => s.trim()).filter(Boolean),
        weekdays: days,
        startMin: parseHm(startAt) ?? -1,
        minutes,
        perDay,
        breakMin,
      }).catch(() => ({ error: "failed" }));
      setAsking(false);
      if (r.error) setError(errText(r.error));
      else onDone();
    });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (hasRoutine && !asking) setAsking(true);
    else run();
  }
  return (
    <section className="rounded-3xl bg-card p-6 shadow-soft">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Sparkles className="size-4" /> {L.auto}
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{L.autoText}</p>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium">{L.autoSubjects}</span>
          <textarea className={cn(field, "h-28 resize-y py-2")} value={subjects} onChange={(e) => setSubjects(e.target.value)} />
        </label>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">{L.autoDays}</legend>
          <div className="flex flex-wrap gap-1.5">
            {WEEK_ORDER.map((d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDays((p) => (on ? p.filter((x) => x !== d) : [...p, d]))}
                  className={cn("h-10 min-w-11 rounded-full border px-2.5 text-sm font-semibold", on ? "border-foreground bg-foreground text-background" : "border-border")}
                >
                  {L.dayShort[d]}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            <span className="mb-1 block font-medium">{L.autoStart}</span>
            <input type="time" className={field} value={startAt} onChange={(e) => setStartAt(e.target.value)} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">{L.length}</span>
            <select className={field} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {LENGTHS.map((m) => (
                <option key={m} value={m}>
                  {L.min.replace("{n}", String(m))}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">{L.autoPerDay}</span>
            <select className={field} value={perDay} onChange={(e) => setPerDay(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">{L.autoBreak}</span>
            <select className={field} value={breakMin} onChange={(e) => setBreakMin(Number(e.target.value))}>
              {[0, 5, 10, 15, 20, 30, 45, 60].map((m) => (
                <option key={m} value={m}>
                  {L.min.replace("{n}", String(m))}
                </option>
              ))}
            </select>
          </label>
        </div>
        {asking && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{L.autoReplace}</p>}
        <div className="flex flex-wrap gap-2">
          <button className={btn} disabled={pending}>
            {asking ? L.autoYes : L.autoMake}
          </button>
          {asking && (
            <button type="button" className={btnGhost} onClick={() => setAsking(false)}>
              {L.cancel}
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}

function SessionDialog({
  L,
  n,
  session,
  onClose,
  onSaved,
  errText,
  defaultDay,
}: {
  L: L;
  n: (v: number | string) => string;
  session: Session | "new" | null;
  onClose: () => void;
  onSaved: () => void;
  errText: (e?: string) => string;
  defaultDay: number;
}) {
  const s = session && session !== "new" ? session : null;
  return (
    <Overlay open={session !== null} onClose={onClose} side="center" title={s ? L.edit : L.add} closeLabel={L.cancel}>
      {session !== null && <SessionForm key={s?.id ?? "new"} L={L} n={n} s={s} defaultDay={defaultDay} onSaved={onSaved} onClose={onClose} errText={errText} />}
    </Overlay>
  );
}

function SessionForm({
  L,
  n,
  s,
  defaultDay,
  onSaved,
  onClose,
  errText,
}: {
  L: L;
  n: (v: number | string) => string;
  s: Session | null;
  defaultDay: number;
  onSaved: () => void;
  onClose: () => void;
  errText: (e?: string) => string;
}) {
  const [weekday, setWeekday] = useState(s?.weekday ?? defaultDay);
  const [startAt, setStartAt] = useState(hm(s?.startMin ?? 16 * 60));
  const [minutes, setMinutes] = useState(s?.minutes ?? 45);
  const [subject, setSubject] = useState(s?.subject ?? "");
  const [note, setNote] = useState(s?.note ?? "");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const lengths = LENGTHS.includes(minutes) ? LENGTHS : [...LENGTHS, minutes].sort((a, b) => a - b);

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await saveSessionAction(s?.id ?? null, { weekday, startMin: parseHm(startAt) ?? -1, minutes, subject, note }).catch(() => ({ error: "failed" }));
      if (r.error) setError(errText(r.error));
      else onSaved();
    });
  }
  function remove() {
    if (!s) return;
    start(async () => {
      const r = await deleteSessionAction(s.id).catch(() => ({ error: "failed" }));
      if (r.error) setError(errText(r.error));
      else onSaved();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 p-4">
      <label className="text-sm">
        <span className="mb-1 block font-medium">{L.subject}</span>
        <input className={field} required maxLength={60} value={subject} placeholder={L.subjectPh} onChange={(e) => setSubject(e.target.value)} autoFocus={!s} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2 text-sm">
          <span className="mb-1 block font-medium">{L.day}</span>
          <select className={field} value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
            {WEEK_ORDER.map((d) => (
              <option key={d} value={d}>
                {L.dayNames[d]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">{L.start}</span>
          <input type="time" required className={field} value={startAt} onChange={(e) => setStartAt(e.target.value)} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">{L.length}</span>
          <select className={field} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
            {lengths.map((m) => (
              <option key={m} value={m}>
                {L.min.replace("{n}", n(m))}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="text-sm">
        <span className="mb-1 block font-medium">{L.note}</span>
        <input className={field} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button className={btn} disabled={pending}>
            {L.save}
          </button>
          <button type="button" className={btnGhost} onClick={onClose}>
            {L.cancel}
          </button>
        </div>
        {s &&
          (asking ? (
            <button type="button" onClick={remove} disabled={pending} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-danger px-4 text-sm font-semibold text-white">
              <Trash2 className="size-4" /> {L.removeSure}
            </button>
          ) : (
            <button type="button" onClick={() => setAsking(true)} className="inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-danger hover:bg-danger-soft">
              <Trash2 className="size-4" /> {L.remove}
            </button>
          ))}
      </div>
    </form>
  );
}

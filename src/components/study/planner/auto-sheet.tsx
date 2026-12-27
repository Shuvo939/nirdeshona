"use client";

import { useEffect, useState } from "react";

import { acceptRoutineAction, plannerChoicesAction, previewRoutineAction, type RoutinePreview } from "@/app/actions/study-planner";
import { toast } from "@/components/community/toast";
import { Loader2, X } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { duration, plannerText } from "@/lib/i18n/planner";
import { compareWeeks, type RoutineSetup, type RoutineSubject } from "@/lib/study/plan-items";
import type { PlannerChoices } from "@/lib/study/planner";
import { hm, parseHm, WEEK_ORDER } from "@/lib/study/planner-rules";
import { cn } from "@/lib/utils";

import { at, digits, field, main, Pick, quiet } from "./parts";

const TOTALS = [30, 45, 60, 90, 120, 150, 180, 240, 300, 360];

/** A routine made in code from subjects, free time, the exam date and weak chapters; shown first, used only when accepted. */
export function AutoSheet({ lang, setup, now, choices, onChoices, onClose, onSaved }: { lang: Locale; setup: RoutineSetup | null; now: { subject: string; minutes: number }[]; choices: PlannerChoices | null; onChoices: (c: PlannerChoices) => void; onClose: () => void; onSaved: () => void }) {
  const T = plannerText(lang);
  const A = T.auto;
  const [subjects, setSubjects] = useState<RoutineSubject[]>(setup?.subjects ?? []);
  const [days, setDays] = useState<Record<number, { on: boolean; from: string; minutes: number }>>(() =>
    Object.fromEntries(WEEK_ORDER.map((wd) => {
      const d = setup?.days.find((x) => x.weekday === wd);
      return [wd, { on: setup ? !!d : wd !== 5, from: hm(d?.startMin ?? 18 * 60), minutes: d?.minutes ?? 120 }];
    })),
  );
  const [session, setSession] = useState(setup?.session ?? 45);
  const [pause, setPause] = useState(setup?.breakMin ?? 10);
  const [extra, setExtra] = useState("");
  const [seen, setSeen] = useState<RoutinePreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let on = true;
    // Their own subjects are ticked to begin with, unless they chose before.
    void (choices ? Promise.resolve(choices) : plannerChoicesAction(lang)).then((c) => {
      if (!on || !c) return;
      if (!choices) onChoices(c);
      if (!setup) setSubjects((now) => (now.length ? now : c.subjects.map((s) => ({ name: s.name.slice(0, 60), subjectId: s.id }))));
    }).catch(() => {});
    return () => {
      on = false;
    };
  }, [choices, lang, onChoices, setup]);

  const has = (id: string) => subjects.some((s) => s.subjectId === id);
  const own = subjects.filter((s) => !s.subjectId || !choices?.subjects.some((c) => c.id === s.subjectId));
  function addExtra() {
    const name = extra.trim().slice(0, 60);
    if (!name || subjects.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    setSubjects([...subjects, { name, subjectId: null }]);
    setExtra("");
  }

  async function make() {
    const list = WEEK_ORDER.flatMap((wd) => (days[wd].on ? [{ weekday: wd as number, startMin: parseHm(days[wd].from) ?? 18 * 60, minutes: days[wd].minutes }] : []));
    if (!subjects.length || !list.length) return setError(T.errors.empty);
    setBusy(true);
    setError(null);
    const r = await previewRoutineAction({ subjects: subjects.slice(0, 20), days: list, session, breakMin: pause }, lang).catch(() => ({ error: "failed" }));
    setBusy(false);
    if ("error" in r) return setError(T.errors[r.error] ?? T.errors.failed);
    setSeen(r);
  }
  async function accept() {
    if (!seen) return;
    setBusy(true);
    setError(null);
    const r = await acceptRoutineAction(seen.sessions).catch(() => ({ error: "failed" as string | undefined }));
    setBusy(false);
    if (r.error) return setError(T.errors[r.error] ?? T.errors.failed);
    toast(A.ready);
    onSaved();
    onClose();
  }

  const alert = error && (
    <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
      {error}
    </p>
  );
  const hoursOf = (list: { minutes: number }[]) => duration(list.reduce((n, s) => n + s.minutes, 0), lang);

  if (seen) {
    const rows = now.length ? compareWeeks(now, seen.sessions) : [];
    const top = Math.max(1, ...rows.flatMap((r) => [r.before, r.after]));
    return (
      <Overlay
        open
        onClose={onClose}
        side="full"
        title={A.review}
        closeLabel={T.close}
        z={70}
        footer={
          <div className="flex flex-col gap-2">
            {alert}
            <div className="flex gap-2">
              <button type="button" onClick={() => setSeen(null)} className={quiet}>
                {A.back}
              </button>
              <button type="button" disabled={busy} onClick={() => void accept()} className={`${main} flex-1`} data-accept-routine>
                {busy && <Loader2 className="size-4 animate-spin" />} {A.accept}
              </button>
            </div>
            {now.length > 0 && <p className="text-center text-xs text-muted-foreground">{A.keeps}</p>}
          </div>
        }
      >
        <div className="flex flex-col gap-5 p-4 sm:p-6" data-routine-preview>
          <div className="flex flex-col gap-1 text-sm">
            <p className="text-base font-semibold">{A.sum.replace("{n}", digits(seen.sessions.length, lang)).replace("{h}", hoursOf(seen.sessions))}</p>
            {seen.daysLeft !== null && seen.daysLeft >= 0 && seen.daysLeft <= 60 && <p className="text-muted-foreground">{A.examIn.replace("{n}", digits(seen.daysLeft, lang))}</p>}
            {seen.weak.length > 0 && <p className="text-muted-foreground">{A.weak.replace("{list}", seen.weak.join("; "))}</p>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {WEEK_ORDER.map((wd) => {
              const list = seen.sessions.filter((s) => s.weekday === wd);
              return list.length ? (
                <section key={wd} className="rounded-2xl bg-muted/60 p-3">
                  <h3 className="text-sm font-semibold">{T.days[wd]}</h3>
                  <ul className="mt-2 flex flex-col gap-2 text-sm">
                    {list.map((s) => (
                      <li key={s.startMin} className="flex gap-3">
                        <span className="w-12 shrink-0 tabular-nums text-muted-foreground">{at(s.startMin, lang)}</span>
                        <span className="min-w-0">
                          <span className="block break-words font-medium">{s.subject}</span>
                          {s.note && <span className="block break-words text-muted-foreground">{s.note}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null;
            })}
          </div>
          {rows.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold">{A.compare}</h3>
              <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-border" /> {A.before}</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-foreground" /> {A.after}</span>
              </div>
              <ul className="mt-3 flex flex-col gap-3">
                {rows.map((r) => (
                  <li key={r.name} className="text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="min-w-0 truncate font-medium">{r.name}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {digits(r.before, lang)} → <span className="font-semibold text-foreground">{duration(r.after, lang)}</span>
                      </span>
                    </div>
                    <div className="mt-1 flex flex-col gap-0.5" aria-hidden>
                      <span className="h-1.5 rounded-full bg-border" style={{ width: `${(r.before / top) * 100}%` }} />
                      <span className="h-1.5 rounded-full bg-foreground" style={{ width: `${(r.after / top) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </Overlay>
    );
  }

  return (
    <Overlay
      open
      onClose={onClose}
      side="full"
      title={A.title}
      closeLabel={T.close}
      z={70}
      footer={
        <div className="flex flex-col gap-2">
          {alert}
          <button type="button" disabled={busy} onClick={() => void make()} className={`${main} w-full`} data-make-routine>
            {busy && <Loader2 className="size-4 animate-spin" />} {A.make}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <p className="text-sm leading-relaxed text-muted-foreground">{A.text}</p>
        <section>
          <h3 className="text-sm font-semibold">{A.subjects}</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {choices?.subjects.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={has(s.id)}
                onClick={() => setSubjects(has(s.id) ? subjects.filter((x) => x.subjectId !== s.id) : [...subjects, { name: s.name.slice(0, 60), subjectId: s.id }])}
                className={cn("min-h-11 rounded-full px-4 text-sm font-semibold", has(s.id) ? "bg-foreground text-background" : "bg-muted hover:bg-border/70")}
              >
                {s.name}
              </button>
            ))}
            {own.map((s) => (
              <button key={s.name} type="button" onClick={() => setSubjects(subjects.filter((x) => x !== s))} aria-label={`${T.remove}: ${s.name}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
                {s.name} <X className="size-4" />
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input value={extra} onChange={(e) => setExtra(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addExtra())} maxLength={60} placeholder={A.morePh} aria-label={A.more} className={field} data-extra-subject />
            <button type="button" onClick={addExtra} className={`${quiet} shrink-0 whitespace-nowrap`}>
              {A.addSubject}
            </button>
          </div>
        </section>
        <section>
          <h3 className="text-sm font-semibold">{A.free}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{A.freeHint}</p>
          <ul className="mt-2 flex flex-col divide-y divide-border">
            {WEEK_ORDER.map((wd) => {
              const d = days[wd];
              const set = (p: Partial<typeof d>) => setDays({ ...days, [wd]: { ...d, ...p } });
              return (
                <li key={wd} className="flex min-h-14 flex-col justify-center gap-x-3 gap-y-1 py-2 sm:flex-row sm:items-center">
                  <label className="flex min-h-11 items-center sm:w-32 gap-2.5 text-sm font-medium">
                    <input type="checkbox" checked={d.on} onChange={(e) => set({ on: e.target.checked })} className="size-5 accent-[var(--foreground)]" /> {T.days[wd]}
                  </label>
                  {d.on && (
                    <span className="flex min-w-0 flex-1 gap-2">
                      <input type="time" value={d.from} onChange={(e) => set({ from: e.target.value })} aria-label={`${T.days[wd]}: ${A.from}`} className={field} />
                      <select value={d.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })} aria-label={`${T.days[wd]}: ${A.howLong}`} className={field}>
                        {[...new Set([...TOTALS, d.minutes])].sort((a, b) => a - b).map((m) => (
                          <option key={m} value={m}>
                            {duration(m, lang)}
                          </option>
                        ))}
                      </select>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        <section className="flex flex-col gap-2 text-sm">
          <h3 className="font-semibold">{A.session}</h3>
          <Pick label={A.session} value={session} onChange={setSession} options={[25, 45, 60, 90].map((m) => ({ v: m, text: duration(m, lang) }))} />
        </section>
        <section className="flex flex-col gap-2 text-sm">
          <h3 className="font-semibold">{A.pause}</h3>
          <Pick label={A.pause} value={pause} onChange={setPause} options={[0, 5, 10, 15].map((m) => ({ v: m, text: m ? duration(m, lang) : A.none }))} />
        </section>
      </div>
    </Overlay>
  );
}

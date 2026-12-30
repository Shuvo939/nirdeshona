"use client";

import { useEffect, useRef, useState } from "react";

import { CopyCheck, Plus, Trash2, X } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import { useHistory } from "@/lib/browser/history";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { ResultToolText } from "@/lib/i18n/result-tools";
import type { Band } from "@/lib/tools/grades";
import { num } from "@/lib/tools/results/numbers";
import { cleanBands, SCALES, scaleOf, topPoint, type ScaleId } from "@/lib/tools/results/scales";
import { bandsOf, courseBand, MAX_COURSES, MAX_SEMS, needFor, newCourse, newSem, newUni, outlook, readUni, sumSem, sumUni, UNI_KEY, type Course, type Sem, type Uni } from "@/lib/tools/results/uni";
import { cn } from "@/lib/utils";

import { chip, Field, fill, iconBtn, Input, softBtn } from "../base/parts";
import { Big, card, cell, Pick, ResultFrame } from "./frame";
import { SemChart } from "./sem-chart";

/** The lines of a rule someone sets: kept as typed, used once they make sense. */
function OwnRule({ bands, onChange, L }: { bands: Band[]; onChange: (b: Band[]) => void; L: ResultToolText }) {
  const [rows, setRows] = useState(() => bands.map((b, id) => ({ id, letter: b.letter, min: String(b.min), point: b.point.toFixed(2) })));
  const put = (next: typeof rows) => {
    setRows(next);
    const good = cleanBands(next.map((r) => ({ letter: r.letter, min: num(r.min) ?? NaN, point: num(r.point) ?? NaN })));
    if (good) onChange(good);
  };
  const box = (r: (typeof rows)[number], k: "min" | "letter" | "point", label: string) => (
    <input aria-label={label} inputMode={k === "letter" ? "text" : "decimal"} value={r[k]} maxLength={k === "letter" ? 4 : 5} onChange={(e) => put(rows.map((x) => (x.id === r.id ? { ...x, [k]: e.target.value } : x)))} className={cn(cell, "w-full min-w-0 text-center tabular-nums")} />
  );
  return (
    <div data-own-rule className="mt-3">
      <p className="text-sm text-muted-foreground">{L.ownText}</p>
      <div className="mt-3 grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-1.5 text-center text-xs text-muted-foreground">
        <span>{L.from}</span><span>{L.grade}</span><span>{L.point}</span><span className="w-9" />
        {rows.map((r) => (
          <div key={r.id} className="contents">
            {box(r, "min", L.from)}{box(r, "letter", L.grade)}{box(r, "point", L.point)}
            <button type="button" disabled={rows.length <= 2} onClick={() => put(rows.filter((x) => x.id !== r.id))} aria-label={fill(L.remove, { name: r.letter })} className={cn(iconBtn, "size-9")}><X className="size-4" /></button>
          </div>
        ))}
      </div>
      <button type="button" disabled={rows.length >= 20} onClick={() => setRows([...rows, { id: Math.max(...rows.map((r) => r.id)) + 1, letter: "", min: "", point: "" }])} className={cn(softBtn, "mt-3")}><Plus className="size-4" /> {L.addBand}</button>
    </div>
  );
}

/** Every semester, by its courses or only its result; the CGPA by the university's own rule; what is still needed. */
export function UniStudio({ locale, L }: { locale: Locale; L: ResultToolText }) {
  const work = useHistory<Uni>(newUni);
  const u = work.now;
  const [ready, setReady] = useState(false);
  const openRef = useRef(work.open);
  useEffect(() => {
    queueMicrotask(() => {
      openRef.current(readUni((k) => { try { return localStorage.getItem(k); } catch { return null; } }));
      setReady(true);
    });
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => { try { localStorage.setItem(UNI_KEY, JSON.stringify(u)); } catch { /* this visit only */ } }, 300);
    return () => window.clearTimeout(t);
  }, [u, ready]);

  const n = (v: number | string) => formatNumber(v, locale);
  const two = (v: number) => n(v.toFixed(2));
  const set = (to: Partial<Uni>, tag?: string) => work.set((x) => ({ ...x, ...to }), tag);
  const sem = (id: number, to: (s: Sem) => Sem, tag?: string) => work.set((x) => ({ ...x, sems: x.sems.map((s) => (s.id === id ? to(s) : s)) }), tag);
  const course = (s: number, id: number, to: Partial<Course>, tag?: string) => sem(s, (x) => ({ ...x, courses: x.courses.map((c) => (c.id === id ? { ...c, ...to } : c)) }), tag);
  const bands = bandsOf(u);
  const top = topPoint(bands);
  const sum = sumUni(u);
  const [goal, rest] = [num(u.goal), num(u.rest)];
  const need = goal !== null && rest ? needFor(u, goal, rest) : null;
  const ahead = rest ? outlook(u, rest) : [];
  const rule = scaleOf(u.scale);
  const semName = (s: Sem, at: number) => s.name || fill(L.sem, { n: n(at + 1) });
  const removeSem = async (s: Sem, at: number) => {
    if (sumSem(s, u) && !(await confirmNow({ title: fill(L.removeSemAsk, { name: semName(s, at) }), text: L.startText, confirmLabel: fill(L.remove, { name: semName(s, at) }) }))) return;
    work.set((x) => ({ ...x, sems: x.sems.filter((y) => y.id !== s.id) }));
  };
  const hasF = u.sems.some((s) => s.mode === "courses" && s.courses.some((c) => courseBand(c, u.by, bands)?.point === 0));

  const sub = sum ? [fill(L.counted, { n: n(sum.credits) }), sum.earned !== sum.credits ? fill(L.earned, { n: n(sum.earned) }) : ""].filter(Boolean).join(" · ") : "";
  const one = sum?.points.length === 1 ? sum.points[0] : null;
  // One semester: its courses are the lines of the card; more: the semesters are.
  const lines: [string, string][] = !sum ? [] : one && one.sem.mode === "courses"
    ? one.sem.courses.flatMap((c, i): [string, string][] => { const b = courseBand(c, u.by, bands); return b && num(c.credit) && !c.again ? [[c.name || fill(L.courseN, { n: n(i + 1) }), b.letter]] : []; })
    : sum.points.map((p) => [semName(p.sem, p.at), p.gpa === null ? "—" : two(p.gpa)]);
  const data = sum && { title: one ? semName(one.sem, one.at) : L.cgpa, name: "", label: one ? L.gpa : L.cgpa, value: two(sum.cgpa), sub, lines, note: L.disclaimer };

  return (
    <ResultFrame
      L={L} work={work} locale={locale} ready={ready} data={data}
      onReset={() => work.set((x) => ({ ...newUni(), scale: x.scale, own: x.own, by: x.by, countF: x.countF }))}
      result={sum && { label: L.cgpa, value: two(sum.cgpa) }}
      choices={
        <>
          <Pick label={L.by} value={u.by} options={[["grade", L.grade], ["marks", L.marks]]} onChange={(by) => set({ by })} />
          <select data-scale aria-label={L.scale} value={u.scale} onChange={(e) => set({ scale: e.target.value as ScaleId })} className={cn(cell, "min-w-0 max-sm:order-last max-sm:w-full sm:max-w-72")}>
            {SCALES.map((s) => <option key={s.id} value={s.id}>{s[locale]}</option>)}
          </select>
        </>
      }
      aside={
        <>
          <Big label={L.cgpa} value={sum ? two(sum.cgpa) : "—"} sub={sum ? sub : L.empty} />
          {sum && sum.points.length > 1 && (
            <section className={cn(card, "p-5")}>
              <h2 className="mb-2 font-semibold">{L.semChart}</h2>
              <SemChart points={sum.points} top={top} L={L} two={two} nameOf={(p) => semName(p.sem, p.at)} short={(p) => n(p.at + 1)} />
            </section>
          )}
          <section className={cn(card, "p-5")}>
            <h2 className="font-semibold">{L.goal}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Field label={L.goalUni}><Input data-goal inputMode="decimal" value={u.goal} maxLength={4} placeholder={n("3.75")} onChange={(e) => set({ goal: e.target.value }, "goal")} /></Field>
              <Field label={L.rest}><Input data-rest inputMode="decimal" value={u.rest} maxLength={5} placeholder={n("45")} onChange={(e) => set({ rest: e.target.value }, "rest")} /></Field>
            </div>
            {need && (
              <p data-need={need.kind} aria-live="polite" className={cn("mt-3 text-sm font-medium leading-relaxed", need.kind === "there" && "text-success")}>
                {need.kind === "there" ? L.there : need.kind === "no" ? fill(L.notUni, { most: two(need.most) }) : fill(L.need, { rest: n(u.rest), gpa: two(need.gpa) })}
              </p>
            )}
            {ahead.length > 0 && (
              <table className="mt-3 w-full text-sm tabular-nums">
                <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-medium">{L.outlook}</th><th className="py-1 text-right font-medium">{L.final}</th></tr></thead>
                <tbody>{ahead.map((a) => <tr key={a.gpa} className="border-t border-border"><td className="py-1.5">{two(a.gpa)}</td><td className="py-1.5 text-right font-semibold">{two(a.cgpa)}</td></tr>)}</tbody>
              </table>
            )}
          </section>
          <details className={cn(card, "p-5")} open={u.scale === "own" || undefined}>
            <summary className="cursor-pointer font-semibold">{L.scale}</summary>
            {u.scale === "own" && ready ? <OwnRule bands={u.own} onChange={(own) => set({ own }, "own")} L={L} /> : (
              <table className="mt-3 w-full text-sm tabular-nums">
                <tbody>{bands.map((b, i) => <tr key={b.letter} className="border-t border-border first:border-0"><td className="py-1 text-muted-foreground">{n(b.min)}–{i ? `<${n(bands[i - 1].min)}` : n(100)}</td><td className="py-1 font-semibold">{b.letter}</td><td className="py-1 text-right">{two(b.point)}</td></tr>)}</tbody>
              </table>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              {rule.source && <><a href={rule.source.url} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">{fill(L.source, { name: rule.source.name, on: formatDate(rule.source.on, locale) })}</a>. </>}
              {L.checkScale}
            </p>
          </details>
        </>
      }
    >
      {u.sems.map((s, at) => {
        const got = sumSem(s, u);
        const name = semName(s, at);
        return (
          <section key={s.id} data-sem={s.mode} aria-label={name} className={cn(card, "overflow-hidden")}>
            <div className="flex items-center gap-2 px-4 pb-1 pt-3">
              <input value={s.name} placeholder={fill(L.sem, { n: n(at + 1) })} aria-label={L.semName} maxLength={40} onChange={(e) => sem(s.id, (x) => ({ ...x, name: e.target.value }), `s${s.id}`)} className="-ml-2 h-10 min-w-0 flex-1 rounded-lg bg-transparent px-2 font-semibold outline-none placeholder:text-foreground hover:bg-muted focus:bg-muted" />
              {got && got.credits > 0 && <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{L.semGpa} <b className="text-base text-foreground">{two(got.points / got.credits)}</b></span>}
              <button type="button" disabled={u.sems.length < 2} onClick={() => void removeSem(s, at)} aria-label={fill(L.remove, { name })} title={fill(L.remove, { name })} className={cn(iconBtn, "-mr-2 hover:text-danger")}><Trash2 className="size-4" /></button>
            </div>
            {s.mode === "total" ? (
              <div className="grid grid-cols-2 gap-3 px-4 pb-4 pt-1">
                <Field label={L.semGpa}><Input data-sem-gpa inputMode="decimal" value={s.gpa} maxLength={5} onChange={(e) => sem(s.id, (x) => ({ ...x, gpa: e.target.value }), `g${s.id}`)} /></Field>
                <Field label={L.credits}><Input data-sem-credits inputMode="decimal" value={s.credits} maxLength={6} onChange={(e) => sem(s.id, (x) => ({ ...x, credits: e.target.value }), `c${s.id}`)} /></Field>
              </div>
            ) : (
              <>
                <ul className="px-4">
                  {s.courses.map((c, i) => {
                    const label = c.name || fill(L.courseN, { n: n(i + 1) });
                    const band = courseBand(c, u.by, bands);
                    return (
                      <li key={c.id} data-course className={cn("flex flex-wrap items-center gap-2 border-t border-border py-2 first:border-t-0 sm:flex-nowrap", c.again && "opacity-60")}>
                        <input value={c.name} placeholder={fill(L.courseN, { n: n(i + 1) })} aria-label={L.course} maxLength={80} onChange={(e) => course(s.id, c.id, { name: e.target.value }, `n${c.id}`)} className="h-10 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-[15px] outline-none hover:bg-muted focus:bg-muted max-sm:basis-full" />
                        <label className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="sm:sr-only">{L.credit}</span><input data-credit inputMode="decimal" value={c.credit} aria-label={`${label}: ${L.credit}`} title={L.credit} maxLength={4} onChange={(e) => course(s.id, c.id, { credit: e.target.value }, `r${c.id}`)} className={cn(cell, "w-14 text-center tabular-nums text-foreground")} /></label>
                        {u.by === "grade" ? (
                          <select data-grade value={bands.some((b) => b.letter === c.letter) ? c.letter : ""} aria-label={`${label}: ${L.grade}`} onChange={(e) => course(s.id, c.id, { letter: e.target.value })} className={cn(cell, "w-28 tabular-nums")}>
                            <option value="">—</option>
                            {bands.map((b) => <option key={b.letter} value={b.letter}>{b.letter} ({n(b.point.toFixed(2))})</option>)}
                          </select>
                        ) : (
                          <>
                            <input data-mark inputMode="decimal" value={c.mark} placeholder={n(100)} aria-label={`${label}: ${L.marks}`} maxLength={5} onChange={(e) => course(s.id, c.id, { mark: e.target.value }, `m${c.id}`)} className={cn(cell, "w-16 text-center tabular-nums")} />
                            <span className="w-16 text-sm tabular-nums text-muted-foreground">{band ? <><b className="text-foreground">{band.letter}</b> {two(band.point)}</> : ""}</span>
                          </>
                        )}
                        <span className="ml-auto flex">
                          <button type="button" aria-pressed={!!c.again} onClick={() => course(s.id, c.id, { again: !c.again })} aria-label={`${label}: ${L.again}`} title={c.again ? L.againOn : L.again} className={cn(iconBtn, "aria-pressed:bg-foreground aria-pressed:text-background")}><CopyCheck className="size-4" /></button>
                          <button type="button" disabled={s.courses.length < 2} onClick={() => sem(s.id, (x) => ({ ...x, courses: x.courses.filter((y) => y.id !== c.id) }))} aria-label={fill(L.remove, { name: label })} title={fill(L.remove, { name: label })} className={cn(iconBtn, "-mr-2")}><X className="size-4" /></button>
                        </span>
                        {c.again && <p className="basis-full pl-2 text-xs text-muted-foreground sm:hidden">{L.againOn}</p>}
                      </li>
                    );
                  })}
                </ul>
                <div className="px-4 pb-4 pt-1">
                  <button type="button" disabled={s.courses.length >= MAX_COURSES} onClick={() => sem(s.id, (x) => ({ ...x, courses: [...x.courses, newCourse(x.courses.at(-1)?.credit)] }))} className={softBtn}><Plus className="size-4" /> {L.addCourse}</button>
                </div>
              </>
            )}
          </section>
        );
      })}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" data-add-sem disabled={u.sems.length >= MAX_SEMS} onClick={() => work.set((x) => ({ ...x, sems: [...x.sems, newSem()] }))} className={cn(softBtn, "bg-card")}><Plus className="size-4" /> {L.addSem}</button>
        <button type="button" data-add-total disabled={u.sems.length >= MAX_SEMS} onClick={() => work.set((x) => ({ ...x, sems: [...x.sems, newSem("total", 0)] }))} title={L.addTotalHint} className={cn(softBtn, "bg-card")}><Plus className="size-4" /> {L.addTotal}</button>
        <p className="basis-full px-1 text-xs text-muted-foreground">{L.addTotal}: {L.addTotalHint}</p>
      </div>
      {hasF && (
        <div className={cn(card, "flex flex-wrap items-center gap-3 p-4")}>
          <p className="min-w-0 flex-1 basis-60 text-sm leading-relaxed text-muted-foreground">{L.countFHint}</p>
          <button type="button" data-count-f aria-pressed={u.countF} onClick={() => set({ countF: !u.countF })} className={chip}>{L.countF}</button>
        </div>
      )}
    </ResultFrame>
  );
}

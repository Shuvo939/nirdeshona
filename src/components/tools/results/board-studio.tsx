"use client";

import { useEffect, useRef, useState } from "react";

import { ArrowRight, Plus, X } from "@/components/icons";
import { useHistory } from "@/lib/browser/history";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { ResultToolText } from "@/lib/i18n/result-tools";
import { subjectChoices } from "@/lib/syllabus/choices";
import { BOARD_BANDS } from "@/lib/tools/grades";
import { bandFor, BOARD_KEY, newBoard, pickSubject, readBoards, sumBoard, tooMuch, wayTo, type Board, type Boards, type Exam, type Row } from "@/lib/tools/results/board";
import { newId, num } from "@/lib/tools/results/numbers";
import { cn } from "@/lib/utils";

import { fill, iconBtn, Input, softBtn } from "../base/parts";
import { Big, card, cell, Pick, ResultFrame } from "./frame";

const GROUP_IDS = ["science", "commerce", "humanities"] as const;
const GOALS = ["5", "4.5", "4"];

/** SSC and HSC: the group's own subjects, marks or grades, the GPA at once, and the shortest way to a wished one. */
export function BoardStudio({ locale, L }: { locale: Locale; L: ResultToolText }) {
  const work = useHistory<Boards>(() => ({ open: "ssc", ssc: newBoard("ssc", "science", locale) }));
  const all = work.now;
  const b = all[all.open]!;
  const [ready, setReady] = useState(false);
  const openRef = useRef(work.open);
  useEffect(() => {
    queueMicrotask(() => {
      openRef.current(readBoards((k) => { try { return localStorage.getItem(k); } catch { return null; } }, locale));
      setReady(true);
    });
  }, [locale]);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => { try { localStorage.setItem(BOARD_KEY, JSON.stringify(all)); } catch { /* this visit only */ } }, 300);
    return () => window.clearTimeout(t);
  }, [all, ready]);

  const n = (v: number | string) => formatNumber(v, locale);
  const two = (v: number) => n(v.toFixed(2));
  const set = (to: (b: Board) => Board, tag?: string) => work.set((x) => ({ ...x, [x.open]: to(x[x.open]!) }), tag);
  const change = (id: number, to: (r: Row) => Row, tag?: string) => set((x) => (x.opt.id === id ? { ...x, opt: to(x.opt) } : { ...x, rows: x.rows.map((r) => (r.id === id ? to(r) : r)) }), tag);
  const setExam = (exam: Exam) => work.set((x) => ({ ...x, open: exam, [exam]: x[exam] ?? newBoard(exam, x[x.open]!.group, locale) }));

  const lists = subjectChoices(b.exam, b.group)!;
  const taken = new Set([...b.rows, b.opt].map((r) => r.slug));
  const sum = sumBoard(b);
  const goal = num(b.goal);
  const way = goal === null ? null : wayTo(b, goal);
  const failed = sum && !sum.passed;
  const nameOf = (r: Row) => r.name || L.subject;

  const line = (r: Row, optional = false) => {
    const band = bandFor(r, b.by);
    const over = b.by === "marks" && tooMuch(r);
    return (
      <li key={r.id} data-subject={r.slug || "own"} className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-border px-4 py-2.5 first:border-t-0 sm:flex-nowrap">
        <div className="min-w-0 max-sm:basis-full sm:flex-1">
          {r.slot ? (
            <select aria-label={L.choose} value={r.slug} onChange={(e) => { const s = lists.choose.find((x) => x.slug === e.target.value); if (s) change(r.id, (x) => pickSubject(b.exam, x, s, locale)); }} className="-ml-1 h-9 max-w-full rounded-lg bg-transparent px-1 text-[15px] font-semibold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-foreground/20">
              {lists.choose.filter((s) => s.slug === r.slug || !taken.has(s.slug)).map((s) => <option key={s.slug} value={s.slug}>{s[locale]}</option>)}
            </select>
          ) : r.slug ? (
            <p className="text-[15px] font-semibold leading-snug">{r.name}</p>
          ) : (
            <Input aria-label={L.subject} placeholder={L.subject} value={r.name} maxLength={80} onChange={(e) => change(r.id, (x) => ({ ...x, name: e.target.value }), `n${r.id}`)} />
          )}
          {over && <p role="alert" className="text-xs font-medium text-danger">{L.tooMuch}</p>}
        </div>
        {b.by === "marks" ? (
          <>
            <input data-mark inputMode="decimal" value={r.mark} maxLength={6} aria-label={`${nameOf(r)}: ${L.marks}`} aria-invalid={over || undefined} onChange={(e) => change(r.id, (x) => ({ ...x, mark: e.target.value }), `m${r.id}`)} className={cn(cell, "w-20 text-center tabular-nums", over && "border-danger")} />
            <label className="flex items-center gap-1 text-sm text-muted-foreground">
              /<input inputMode="numeric" value={n(r.full)} maxLength={3} aria-label={fill(L.outOfLabel, { name: nameOf(r) })} onChange={(e) => { const v = num(e.target.value); if (v && v <= 999) change(r.id, (x) => ({ ...x, full: v }), `f${r.id}`); }} className="h-11 w-12 rounded-lg bg-transparent text-center tabular-nums outline-none hover:bg-muted focus:bg-muted lg:h-10" />
            </label>
          </>
        ) : (
          <select data-grade value={r.letter} aria-label={`${nameOf(r)}: ${L.grade}`} onChange={(e) => change(r.id, (x) => ({ ...x, letter: e.target.value }))} className={cn(cell, "w-28")}>
            <option value="">—</option>
            {BOARD_BANDS.map((x) => <option key={x.letter} value={x.letter}>{x.letter}</option>)}
          </select>
        )}
        <span className={cn("ml-auto w-20 text-right text-sm tabular-nums sm:ml-0", band && !band.point ? "font-semibold text-danger" : "text-muted-foreground")}>{band ? <><b className={band.point ? "text-foreground" : ""}>{band.letter}</b> {two(band.point)}</> : "—"}</span>
        <button type="button" onClick={() => (optional ? set((x) => ({ ...x, useOpt: false })) : set((x) => ({ ...x, rows: x.rows.filter((y) => y.id !== r.id) })))} disabled={!optional && b.rows.length < 2} aria-label={fill(L.remove, { name: nameOf(r) })} title={fill(L.remove, { name: nameOf(r) })} className={cn(iconBtn, "-mr-2")}><X className="size-4" /></button>
      </li>
    );
  };

  const counted = [...b.rows, ...(b.useOpt ? [b.opt] : [])].map((r) => ({ r, band: bandFor(r, b.by) }));
  const title = fill(L.boardTitle, { exam: L.exams[b.exam], group: L.groups[b.group] });
  const value = !sum ? "—" : failed ? "F" : two(sum.gpa);
  const sub = !sum ? "" : failed ? fill(L.failedIn, { list: sum.failed.join(", ") }) : [sum.letter, b.useOpt && sum.gpa !== sum.withoutOptional ? fill(L.without, { n: two(sum.withoutOptional) }) : "", sum.done < sum.all ? fill(L.soFar, { n: n(sum.done), all: n(sum.all) }) : ""].filter(Boolean).join(" · ");
  const data = sum && { title, name: "", label: L.gpa, value, sub, lines: counted.filter((x) => x.band).map(({ r, band }): [string, string] => [r === b.opt ? `${nameOf(r)} (${L.opt})` : nameOf(r), b.by === "marks" ? `${band!.letter} · ${n(r.mark)}/${n(r.full)}` : band!.letter]), note: L.disclaimer };

  return (
    <ResultFrame
      L={L} work={work} locale={locale} ready={ready} data={data}
      onReset={() => set((x) => ({ ...newBoard(x.exam, x.group, locale), by: x.by }))}
      result={sum && { label: L.gpa, value }}
      choices={
        <>
          <Pick label={L.exam} value={b.exam} options={[["ssc", L.exams.ssc], ["hsc", L.exams.hsc]]} onChange={setExam} />
          <Pick label={L.by} value={b.by} options={[["marks", L.marks], ["grade", L.grade]]} onChange={(by) => set((x) => ({ ...x, by }))} />
          <div className="order-last w-full sm:order-none sm:w-auto"><Pick label={L.group} value={b.group} options={GROUP_IDS.map((g) => [g, L.groups[g]] as const)} onChange={(g) => set((x) => newBoard(x.exam, g, locale, x))} /></div>
        </>
      }
      aside={
        <>
          <Big label={title} value={failed ? L.failed : value} bad={!!failed} sub={sum ? sub : L.empty} />
          <section className={cn(card, "p-5")}>
            <h2 className="font-semibold">{L.goal}</h2>
            <div className="mt-3 flex items-center gap-2">
              <input data-goal inputMode="decimal" value={b.goal} maxLength={4} placeholder={n("5.00")} aria-label={L.goalBoard} onChange={(e) => set((x) => ({ ...x, goal: e.target.value }), "goal")} className={cn(cell, "w-20 text-center tabular-nums")} />
              {GOALS.map((g) => <button key={g} type="button" aria-pressed={goal === Number(g)} onClick={() => set((x) => ({ ...x, goal: g }))} className="h-10 flex-1 rounded-xl border border-border text-sm font-semibold tabular-nums hover:bg-muted aria-pressed:border-foreground lg:h-9">{two(Number(g))}</button>)}
            </div>
            {way && (
              <div data-way={way.kind} className="mt-3 text-sm leading-relaxed" aria-live="polite">
                {way.kind === "there" && <p className="font-medium text-success">{L.there}</p>}
                {way.kind === "rest" && <p>{fill(L.restNeed, { left: n(way.left), point: two(way.point), letter: way.letter })}</p>}
                {way.kind === "no" && <p>{way.most ? fill(L.notBoard, { most: two(way.most) }) : L.notFailed}</p>}
                {way.kind === "steps" && (
                  <>
                    <p className="text-muted-foreground">{fill(L.steps, { gpa: two(way.gpa) })}</p>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {way.steps.map((s) => (
                        <li key={s.row.id} className="flex items-start gap-2"><ArrowRight className="mt-1 size-3.5 shrink-0 text-success" /><span><b className="font-semibold">{fill(L.step, { name: nameOf(s.row), from: s.from, to: s.to })}</b>, {fill(L.more, { n: n(s.marks) })}</span></li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </section>
          {sum && (
            <section className={cn(card, "p-5")} aria-label={L.chart}>
              <h2 className="font-semibold">{L.chart}</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {counted.map(({ r, band }) => (
                  <li key={r.id} className="text-sm">
                    <span className="flex justify-between gap-2"><span className="truncate">{nameOf(r)}</span><span className="tabular-nums text-muted-foreground">{band ? two(band.point) : "—"}</span></span>
                    <span aria-hidden className="mt-0.5 block h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-success transition-[width]" style={{ width: `${((band?.point ?? 0) / 5) * 100}%` }} /></span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      }
    >
      <section className={cn(card, "overflow-hidden")} aria-label={L.subject}>
        <ul>{b.rows.map((r) => line(r))}</ul>
        <div className="border-t border-border bg-muted/40 px-4 py-2 text-sm">
          <b className="font-semibold">{L.opt}</b> <span className="text-muted-foreground">{L.optHint}</span>
        </div>
        {b.useOpt ? <ul>{line(b.opt, true)}</ul> : <p className="px-4 py-3"><button type="button" onClick={() => set((x) => ({ ...x, useOpt: true }))} className={softBtn}><Plus className="size-4" /> {L.opt}</button></p>}
      </section>
      <div>
        <button type="button" disabled={b.rows.length >= 15} onClick={() => set((x) => ({ ...x, rows: [...x.rows, { id: newId(), slug: "", name: "", full: 100, mark: "", letter: "" }] }))} className={cn(softBtn, "bg-card")}><Plus className="size-4" /> {L.addSubject}</button>
      </div>
      <p className="px-1 text-xs leading-relaxed text-muted-foreground">{L.boardNote}</p>
    </ResultFrame>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { toast } from "@/components/community/toast";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Copy, Printer, Trash2 } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { saveFile } from "@/lib/browser/zip";
import type { Locale } from "@/lib/i18n/config";
import type { DailyText } from "@/lib/i18n/daily-studio";
import { toBanglaDigits } from "@/lib/tools/amount-words";
import { BN_SEASONS, BN_SEASONS_EN } from "@/lib/tools/bangla-date";
import { dateIn, dayFrom, dayOf, gregorian, ics, lengthOf, LIST, MOON, monthOf, monthsOf, noteIn, runs, specials, startOf, step, weekday, YEARS, type Month, type Note, type Special, type System } from "@/lib/tools/daily/calendar";
import { cn } from "@/lib/utils";

import { footBtn, StudioFoot } from "../base/foot";
import { fill, iconBtn, Input, softBtn } from "../base/parts";
import { card, cell, Pick } from "../results/frame";
import { todayDhaka, useStored } from "../ui";

type Saved = { v: 1; lead: System; moon: number; notes: Note[] };
const START: Saved = { v: 1, lead: "en", moon: MOON, notes: [] };
const valid = (x: unknown) => {
  const s = x as Partial<Saved> | null;
  return !!s && s.v === 1 && ["en", "bn", "hi"].includes(s.lead ?? "") && [-2, -1, 0].includes(s.moon ?? 9) && Array.isArray(s.notes) && s.notes.every((n) => typeof n?.n === "number" && typeof n.text === "string");
};
const SYSTEMS = ["en", "bn", "hi"] as const;
const REPORT = "https://thefinancialexpress.com.bd/national/govt-publishes-list-of-public-holidays-for-2027";
const isOff = (x: Special) => x.kind === "off" || x.kind === "order";

/** English, Bangla and Hijri on one page: the month, any date in the three, the holidays and one's own notes. */
export function CalendarTool({ locale, L }: { locale: Locale; L: DailyText }) {
  const T = L.cal;
  const bn = locale === "bn";
  const [s, setS, ready] = useStored<Saved>("nd.tools.calendar.v1", START, valid);
  const [today, setToday] = useState<number | null>(null);
  const [sel, setSel] = useState(() => dayOf(LIST.year, 0, 1));
  const [view, setView] = useState<Month>({ system: "en", y: LIST.year, m: 0 });
  const [year, setYear] = useState<number>(LIST.year);
  const [text, setText] = useState("");
  const [yearly, setYearly] = useState(false);
  const [printing, setPrinting] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const { lead, moon, notes } = s;

  useEffect(() => {
    if (!ready) return;
    queueMicrotask(() => {
      const n = dayFrom(todayDhaka())!;
      setToday(n);
      setSel(n);
      setView(monthOf(lead, n, moon));
      setYear(Math.max(LIST.year, gregorian(n).y));
    });
    // Once, when what was kept has been read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const num = (v: number) => (bn ? toBanglaDigits(v) : String(v));
  const nameOf = (sys: System, m: number) => monthsOf(sys, bn)[m];
  const say = (sys: System, n: number, short = false) => {
    const d = dateIn(sys, n, moon);
    return `${num(d.d)} ${nameOf(sys, d.m)}${short ? "" : ` ${num(d.y)}${sys === "bn" ? ` ${T.bs}` : sys === "hi" ? ` ${T.ah}` : ""}`}`;
  };
  const days = T.longDays.split("|");
  const gap = (n: number) => {
    if (today === null) return "";
    const k = n - today;
    return k === 0 ? T.isToday : k === 1 ? T.tomorrow : k === -1 ? T.yesterday : fill(k > 0 ? T.left : T.ago, { n: num(Math.abs(k)) });
  };

  const go = (n: number, focus = false) => {
    const y = gregorian(n).y;
    if (y < YEARS.en[0] || y > YEARS.en[1]) return;
    setSel(n);
    setView(monthOf(lead, n, moon));
    if (focus) requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-n="${n}"]`)?.focus());
  };
  const turn = (by: number) => {
    const next = step(view, by);
    const [a, b] = YEARS[lead];
    if (next.y >= a && next.y <= b) setView(next);
  };
  const keys = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (by) {
      e.preventDefault();
      go(sel + by, true);
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      const next = step(monthOf(lead, sel, moon), e.key === "PageUp" ? -1 : 1);
      go(startOf(next, moon) + Math.min(dateIn(lead, sel, moon).d, lengthOf(next, moon)) - 1, true);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      go(e.key === "Home" ? sel - weekday(sel) : sel + 6 - weekday(sel), true);
    }
  };
  const leadBy = (k: System) => {
    setS((o) => ({ ...o, lead: k }));
    setView(monthOf(k, sel, moon));
  };
  const setMoon = (m: number) => {
    setS((o) => ({ ...o, moon: m }));
    setView(monthOf(lead, sel, m));
  };

  const first = startOf(view, moon);
  const size = lengthOf(view, moon);
  const from = first - weekday(first);
  /** What is kept on each day that can be seen, and in the year after. */
  const marks = useMemo(() => {
    const map = new Map<number, Special[]>();
    const now = gregorian(from).y;
    for (const y of new Set([now, gregorian(from + 41).y, gregorian(sel).y, ...(today === null ? [] : [gregorian(today).y, gregorian(today).y + 1])])) for (const x of specials(y, moon)) map.set(x.n, [...(map.get(x.n) ?? []), x]);
    return map;
  }, [from, sel, today, moon]);
  const notesOn = (n: number) => notes.filter((x) => noteIn(x, gregorian(n).y) === n);
  const others = SYSTEMS.filter((k) => k !== lead);
  const spanOf = (k: System) => {
    const [a, b] = [dateIn(k, first, moon), dateIn(k, first + size - 1, moon)];
    const [p, q] = [nameOf(k, a.m), nameOf(k, b.m)];
    return a.m === b.m ? `${p} ${num(a.y)}` : a.y === b.y ? `${p} – ${q} ${num(a.y)}` : `${p} ${num(a.y)} – ${q} ${num(b.y)}`;
  };
  const kindOf = (x: Special) => (x.kind === "off" ? T.off : x.kind === "order" ? T.order : x.kind === "hills" ? T.hills : T.kept);
  const nameFor = (x: Special) => (bn ? x.bn : x.en);

  const list = useMemo(() => specials(year, moon), [year, moon]);
  /** The days of one feast in a row are one line. */
  const folded = useMemo(() => {
    const out: { x: Special; to: number }[] = [];
    for (const x of list) {
      const same = out.find((o) => o.x.en === x.en && o.x.kind === x.kind && o.to === x.n - 1);
      if (same) same.to = x.n;
      else out.push({ x, to: x.n });
    }
    return out;
  }, [list]);
  const span = (a: number, b: number) => (a === b ? say("en", a, true) : gregorian(a).m === gregorian(b).m ? `${num(gregorian(a).d)}–${say("en", b, true)}` : `${say("en", a, true)} – ${say("en", b, true)}`);
  const rows = useMemo(() => runs(list, year), [list, year]);
  const soon = useMemo(() => {
    if (today === null) return [];
    const y = gregorian(today).y;
    const all: { n: number; title: string; own?: boolean; off?: boolean }[] = [];
    for (const k of [y, y + 1]) {
      for (const x of specials(k, moon)) all.push({ n: x.n, title: bn ? x.bn : x.en, off: isOff(x) });
      for (const x of notes) {
        const n = noteIn(x, k);
        if (n !== null) all.push({ n, title: x.text, own: true });
      }
    }
    // A feast of several days is one line.
    return all.filter((x) => x.n >= today).sort((a, b) => a.n - b.n).filter((x, i, l) => l.findIndex((o) => o.title === x.title) === i).slice(0, 6);
  }, [today, moon, notes, bn]);

  const summary = [`${days[weekday(sel)]}, ${say("en", sel)}`, say("bn", sel), say("hi", sel), ...(marks.get(sel) ?? []).map(nameFor)].join("\n");
  const copy = () => void navigator.clipboard.writeText(summary).then(() => toast(L.copied), () => toast(L.failed));
  const keep = () => {
    const t = text.trim();
    if (!t) return;
    setS((o) => ({ ...o, notes: [...o.notes, { id: crypto.randomUUID(), n: sel, text: t.slice(0, 120), ...(yearly ? { yearly: true } : {}) }].slice(-300) }));
    setText("");
    setYearly(false);
    toast(T.noteSaved);
  };
  const drop = (x: Note) => {
    setS((o) => ({ ...o, notes: o.notes.filter((n) => n.id !== x.id) }));
    toast(L.removed, 6000, { label: L.undo, run: () => setS((o) => ({ ...o, notes: [...o.notes, x] })) });
  };
  const download = () => {
    const own = notes.map((x) => ({ n: x.n, title: x.text, yearly: x.yearly }));
    saveFile(ics([...list.map((x) => ({ n: x.n, title: nameFor(x) })), ...own], fill(T.list, { y: year })), `nirdeshona-${year}.ics`, "text/calendar");
  };

  const season = Math.floor(dateIn("bn", sel, moon).m / 2);
  const own = notesOn(sel);
  const cells = Array.from({ length: 42 }, (_, i) => from + i);
  const title = `${nameOf(lead, view.m)} ${num(view.y)}`;
  const pickSel = cn(cell, "px-2 font-semibold");
  const at = dateIn(lead, sel, moon);
  const [y0, y1] = YEARS[lead];

  return (
    <div data-calendar data-ready={today !== null || undefined}>
      {printing && (
        <PdfDocument filename={title} onDone={() => setPrinting(false)}>
          <div className="pdf-head"><b>{title}</b><span>{others.map(spanOf).join(" · ")}</span></div>
          <table className="pdf-table" style={{ tableLayout: "fixed" }}>
            <thead><tr>{T.days.split("|").map((d) => <th key={d}>{d}</th>)}</tr></thead>
            <tbody>
              {Array.from({ length: Math.ceil((first - from + size) / 7) }, (_, w) => (
                <tr key={w}>
                  {cells.slice(w * 7, w * 7 + 7).map((n) => {
                    const inside = n >= first && n < first + size;
                    return (
                      <td key={n} style={{ height: "27mm", verticalAlign: "top", textAlign: "left" }}>
                        {inside && (
                          <>
                            <b style={{ fontSize: "15pt" }}>{num(dateIn(lead, n, moon).d)}</b>
                            <div style={{ fontSize: "7.5pt" }}>{others.map((k) => say(k, n, true)).join(" · ")}</div>
                            <div style={{ fontSize: "7.5pt", fontWeight: 600 }}>{[...(marks.get(n) ?? []).map(nameFor), ...notesOn(n).map((x) => x.text)].join(", ")}</div>
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pdf-foot"><span /><span>nirdeshona.com</span></div>
        </PdfDocument>
      )}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <section className={cn(card, "min-w-0 p-3 sm:p-4", today === null && "invisible")}>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1">
                <button type="button" onClick={() => turn(-1)} aria-label={T.prev} title={T.prev} className={iconBtn}><ChevronLeft className="size-5" /></button>
                <select aria-label={T.month} value={view.m} onChange={(e) => setView({ ...view, m: +e.target.value })} className={cn(pickSel, "min-w-0 flex-1")}>
                  {monthsOf(lead, bn).map((m, i) => <option key={m} value={i}>{m}</option>)}
                </select>
                <select aria-label={T.year} value={view.y} onChange={(e) => setView({ ...view, y: +e.target.value })} className={pickSel}>
                  {Array.from({ length: y1 - y0 + 1 }, (_, i) => <option key={i} value={y0 + i}>{num(y0 + i)}</option>)}
                </select>
                <button type="button" onClick={() => turn(1)} aria-label={T.next} title={T.next} className={iconBtn}><ChevronRight className="size-5" /></button>
              </div>
              <button type="button" data-today disabled={today === null} onClick={() => go(today!)} aria-label={T.today} title={T.today} className={cn(softBtn, "px-3")}><CalendarDays className="size-4" /> <span className="hidden 2xl:inline">{T.today}</span></button>
              <div className="max-sm:w-full"><Pick label={T.lead} value={lead} options={[["en", T.en], ["bn", T.bn], ["hi", T.hi]]} onChange={leadBy} /></div>
            </div>
            <h2 className="sr-only" aria-live="polite">{title}</h2>
            <p data-span className="mt-2 px-1 text-sm text-muted-foreground">{others.map(spanOf).join("  ·  ")}</p>
            <div ref={grid} role="grid" aria-label={title} onKeyDown={keys} className="mt-2">
              <div role="row" className="grid grid-cols-7">
                {T.days.split("|").map((d, i) => <span key={d} role="columnheader" aria-label={days[i]} className={cn("py-1.5 text-center text-xs font-semibold text-muted-foreground", i >= 5 && "text-danger")}>{d}</span>)}
              </div>
              {Array.from({ length: 6 }, (_, w) => (
                <div key={w} role="row" className="grid grid-cols-7 gap-1 pb-1">
                  {cells.slice(w * 7, w * 7 + 7).map((n) => {
                    const inside = n >= first && n < first + size;
                    const kept = marks.get(n) ?? [];
                    const off = weekday(n) >= 5 || kept.some(isOff);
                    const on = n === sel;
                    return (
                      <button
                        key={n}
                        type="button"
                        role="gridcell"
                        data-n={n}
                        aria-selected={on}
                        aria-current={n === today ? "date" : undefined}
                        tabIndex={on || (n === first && (sel < from || sel > from + 41)) ? 0 : -1}
                        onClick={() => go(n)}
                        aria-label={[days[weekday(n)], ...SYSTEMS.map((k) => say(k, n)), ...kept.map(nameFor), ...notesOn(n).map((x) => x.text)].join(", ")}
                        className={cn(
                          "relative flex h-15 min-w-0 flex-col items-center justify-center rounded-xl transition hover:bg-muted sm:h-17",
                          kept.some(isOff) && "bg-danger/8",
                          n === today && "ring-2 ring-inset ring-foreground/60",
                          on && "bg-foreground text-background hover:bg-foreground",
                          !inside && "opacity-35",
                        )}
                      >
                        <span className={cn("text-lg font-bold leading-tight tabular-nums sm:text-xl", off && !on && "text-danger")}>{num(dateIn(lead, n, moon).d)}</span>
                        <span aria-hidden className={cn("flex w-full justify-center gap-2.5 text-xs leading-tight tabular-nums text-muted-foreground", on && "text-background/75")}>
                          {others.map((k) => <span key={k}>{num(dateIn(k, n, moon).d)}</span>)}
                        </span>
                        {(kept.length > 0 || notesOn(n).length > 0) && (
                          <span aria-hidden className="absolute right-1.5 top-1.5 flex gap-0.5">
                            {kept.length > 0 && <i className={cn("size-1.5 rounded-full", kept.some(isOff) ? "bg-danger" : "bg-muted-foreground")} />}
                            {notesOn(n).length > 0 && <i className="size-1.5 rounded-full bg-pager" />}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>

        <aside className={cn("mt-4 flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:mt-0", today === null && "invisible")}>
          <section data-day className={cn(card, "p-5")} aria-live="polite">
            <p className="flex justify-between gap-2 text-sm font-medium text-muted-foreground"><span>{days[weekday(sel)]}</span><span data-gap>{gap(sel)}</span></p>
            <p className="mt-1 font-display text-2xl font-bold leading-tight">{say(lead, sel)}</p>
            {others.map((k) => <p key={k} className="mt-1 font-semibold">{say(k, sel)}</p>)}
            <p className="mt-2 text-xs text-muted-foreground">{fill(T.season, { s: (bn ? BN_SEASONS : BN_SEASONS_EN)[season] })} · {T.dusk}</p>
            {(marks.get(sel) ?? []).map((x, i) => <p key={i} className="mt-3 rounded-xl bg-muted/60 px-3 py-2 text-sm"><b className="block font-semibold">{nameFor(x)}</b><span className="text-muted-foreground">{kindOf(x)}{x.moon && ` · ${T.moon}`}</span></p>)}
            {own.map((x) => (
              <p key={x.id} data-note className="mt-3 flex items-center gap-2 rounded-xl border border-border pl-3 text-sm"><span className="min-w-0 flex-1 break-words py-2">{x.text}{x.yearly && <span className="block text-xs text-muted-foreground">{T.yearly}</span>}</span><button type="button" onClick={() => drop(x)} aria-label={`${L.remove}: ${x.text}`} className={iconBtn}><Trash2 className="size-4" /></button></p>
            ))}
            <form className="mt-3 flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); keep(); }}>
              <Input aria-label={T.note} placeholder={T.notePh} value={text} maxLength={120} onChange={(e) => setText(e.target.value)} />
              {text.trim() && (
                <div className="flex items-center justify-between gap-2">
                  <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} className="size-4 accent-foreground" /> {T.yearly}</label>
                  <button type="submit" className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">{T.add}</button>
                </div>
              )}
              <p className="text-xs text-muted-foreground">{T.noteHere}</p>
            </form>
          </section>

          <section data-find className={cn(card, "p-4")}>
            <h2 className="font-bold">{T.find}</h2>
            <p className="mb-3 text-xs text-muted-foreground">{T.findText}</p>
            <Pick label={T.find} value={lead} options={[["en", T.en], ["bn", T.bn], ["hi", T.hi]]} onChange={leadBy} />
            <div className="mt-2 grid grid-cols-[4rem_1fr_5.5rem] gap-2">
              <select aria-label={T.day} value={at.d} onChange={(e) => go(startOf({ system: lead, y: at.y, m: at.m }, moon) + +e.target.value - 1)} className={pickSel}>
                {Array.from({ length: lengthOf({ system: lead, y: at.y, m: at.m }, moon) }, (_, i) => <option key={i} value={i + 1}>{num(i + 1)}</option>)}
              </select>
              <select aria-label={T.month} value={at.m} onChange={(e) => { const k = { system: lead, y: at.y, m: +e.target.value }; go(startOf(k, moon) + Math.min(at.d, lengthOf(k, moon)) - 1); }} className={cn(pickSel, "min-w-0")}>
                {monthsOf(lead, bn).map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
              <select aria-label={T.year} value={at.y} onChange={(e) => { const k = { system: lead, y: +e.target.value, m: at.m }; go(startOf(k, moon) + Math.min(at.d, lengthOf(k, moon)) - 1); }} className={pickSel}>
                {Array.from({ length: y1 - y0 + 1 }, (_, i) => <option key={i} value={y0 + i}>{num(y0 + i)}</option>)}
              </select>
            </div>
          </section>

          <section className={cn(card, "p-4")}>
            <h2 className="font-bold">{T.soon}</h2>
            <ul className="mt-1">
              {soon.map((x, i) => (
                <li key={i} className="border-t border-border first:border-0">
                  <button type="button" onClick={() => go(x.n)} className="flex w-full items-center gap-3 rounded-lg py-2 text-left text-sm transition hover:bg-muted/60">
                    <i aria-hidden className={cn("size-2 shrink-0 rounded-full", x.own ? "bg-pager" : x.off ? "bg-danger" : "bg-muted-foreground")} />
                    <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{x.title}</b><span className="text-xs text-muted-foreground">{say("en", x.n, true)}</span></span>
                    <span className="shrink-0 text-xs font-semibold">{gap(x.n)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className={cn(card, "flex flex-col gap-2 p-4")}>
            <h2 className="font-bold">{T.take}</h2>
            <button type="button" onClick={copy} className={cn(softBtn, "justify-start max-lg:hidden")}><Copy className="size-4" /> {L.copy}</button>
            <button type="button" data-print onClick={() => setPrinting(true)} className={cn(softBtn, "justify-start")}><Printer className="size-4" /> {T.print}</button>
            <button type="button" data-ics onClick={download} className={cn(softBtn, "justify-start")}><CalendarPlus className="size-4" /> {T.ics}</button>
            <p className="text-xs text-muted-foreground">{fill(T.icsText, { y: num(year) })}</p>
          </section>

          <section data-moon className={cn(card, "p-4")}>
            <h2 className="font-bold">{T.moonIs}</h2>
            <p className="mb-3 text-xs text-muted-foreground">{T.moonText}</p>
            <Pick label={T.moonIs} value={String(moon)} options={[["-2", T.less], ["-1", T.usual], ["0", T.more]]} onChange={(k) => setMoon(+k)} />
          </section>
        </aside>

          <section className={cn(card, "mt-4 min-w-0 p-4 sm:p-5 lg:col-start-1 lg:row-start-2 lg:mt-0")} data-holidays>
            <div className="flex items-center gap-1">
              <h2 className="min-w-0 flex-1 text-lg font-bold">{fill(T.list, { y: num(year) })}</h2>
              <button type="button" disabled={year <= YEARS.en[0]} onClick={() => setYear(year - 1)} aria-label={T.prevYear} title={T.prevYear} className={iconBtn}><ChevronLeft className="size-5" /></button>
              <button type="button" disabled={year >= YEARS.en[1]} onClick={() => setYear(year + 1)} aria-label={T.nextYear} title={T.nextYear} className={iconBtn}><ChevronRight className="size-5" /></button>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {year === LIST.year ? <>{fill(T.source, { d: say("en", dayFrom(LIST.on)!) })} <a href={REPORT} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground underline underline-offset-4">{T.sourceName}</a></> : fill(T.noList, { y: num(year) })}
            </p>
            {rows.length > 0 && (
              <div className="mt-3">
                <h3 className="text-sm font-semibold">{T.runs}</h3>
                <ul className="mt-1.5 flex flex-wrap gap-2">
                  {rows.map((r) => (
                    <li key={r.from}>
                      <button type="button" onClick={() => go(r.from)} title={[...new Set(r.names.map(nameFor))].join(", ")} className="min-h-10 rounded-xl border border-border px-3 text-sm transition hover:bg-muted"><b>{fill(T.run, { n: num(r.days) })}</b> · {span(r.from, r.from + r.days - 1)}</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <ul className="mt-3 flex flex-col">
              {folded.map(({ x, to }, i) => (
                <li key={`${x.n}-${i}`} className="border-t border-border">
                  <button type="button" onClick={() => go(x.n)} className="grid w-full grid-cols-[6.5rem_1fr] gap-x-3 rounded-lg py-2.5 text-left transition hover:bg-muted/60 sm:grid-cols-[7.5rem_1fr_auto]">
                    <span className="text-sm"><b className="block font-semibold">{span(x.n, to)}</b><span className="text-muted-foreground">{days[weekday(x.n)]}{to > x.n && ` – ${days[weekday(to)]}`}</span></span>
                    <span className="min-w-0 text-sm"><b className="block font-semibold">{nameFor(x)}</b><span className="text-muted-foreground">{say("bn", x.n, true)}{x.moon && ` · ${T.moon}`}{x.guess && ` · ${T.guess}`}</span></span>
                    <span className={cn("self-center text-xs text-muted-foreground max-sm:col-start-2", isOff(x) && "font-semibold text-danger")}>{kindOf(x)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
      </div>
      <StudioFoot label={L.copy}>
        <p className="flex h-15 min-w-0 flex-col justify-center px-4">
          <span className="truncate text-xs text-muted-foreground">{others.map((k) => say(k, sel)).join(" · ")}</span>
          <span className="truncate font-bold leading-tight">{say(lead, sel)}</span>
        </p>
        <button type="button" onClick={copy} className={footBtn}><Copy className="size-5" /> {L.copy}</button>
      </StudioFoot>
    </div>
  );
}

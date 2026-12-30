"use client";

import { useEffect, useState } from "react";

import { Cake, CalendarDays, CircleAlert, CircleCheck, Copy } from "@/components/icons";
import { addTo, ageBetween, limitDays, nextBirthday, parseYmd, withinLimit, type Ymd } from "@/lib/tools/age";
import { toBanglaDigits, toLatinDigits } from "@/lib/tools/amount-words";
import { cn } from "@/lib/utils";

import { chip, fill, iconBtn, softBtn } from "../base/parts";
import { todayDhaka, useStored } from "../ui";
import { card, cell, copyText, Frame, grid, note, Num, numbers, Pick, val, type Props, type Result } from "./parts";

const MODES = ["age", "between", "add"] as const;
type State = { mode: (typeof MODES)[number]; dob: string; on: string; min: string; max: string; from: string; to: string; incl: boolean; start: string; y: string; m: string; d: string; way: "later" | "before" };
const first: State = { mode: "age", dob: "", on: "", min: "18", max: "32", from: "", to: "", incl: false, start: "", y: "", m: "", d: "", way: "later" };
const ok = (v: unknown) => !!v && typeof v === "object" && Object.entries(v).every(([k, x]) => !(k in first) || typeof x === typeof first[k as keyof State]);
const LIMITS = [["govt", "18", "32"], ["bcs", "21", "32"]] as const;

/** Day, month and year apart: a date of birth is typed quickly, without turning a calendar back thirty years. */
function DateIn({ label, name, value, onChange, locale, L, onToday, hint }: Props & { label: string; name: string; value: string; onChange: (v: string) => void; onToday?: () => void; hint?: string }) {
  const split = (v: string) => { const p = parseYmd(v); return p ? { d: String(p.d), m: String(p.m + 1), y: String(p.y) } : { d: "", m: "", y: "" }; };
  const [part, setPart] = useState(() => split(value));
  const [seen, setSeen] = useState(value);
  // Changed from outside: a button, or what was kept arriving.
  if (seen !== value) { setSeen(value); if (value) setPart(split(value)); }
  const change = (k: "d" | "m" | "y", v: string) => {
    const now = { ...part, [k]: k === "m" ? v : toLatinDigits(v).replace(/\D/g, "").slice(0, k === "y" ? 4 : 2) };
    setPart(now);
    const text = now.y.length === 4 && now.m && now.d ? `${now.y}-${now.m.padStart(2, "0")}-${now.d.padStart(2, "0")}` : "";
    const good = parseYmd(text) ? text : "";
    setSeen(good);
    onChange(good);
  };
  const bad = part.y.length === 4 && !!part.m && !!part.d && !value;
  const show = (v: string) => (locale === "bn" ? toBanglaDigits(v) : v);
  return (
    <fieldset data-date={name} className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-[4rem_minmax(0,1fr)_5.5rem] gap-2">
        <input inputMode="numeric" aria-label={`${label}: ${L.a.day}`} placeholder={L.a.day} value={show(part.d)} onChange={(e) => change("d", e.target.value)} className={cn(cell, "h-12 w-full text-center tabular-nums lg:h-11")} />
        <select aria-label={`${label}: ${L.a.month}`} value={part.m} onChange={(e) => change("m", e.target.value)} className={cn(cell, "h-12 w-full lg:h-11")}>
          <option value="">{L.a.month}</option>
          {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthName(i, locale)}</option>)}
        </select>
        <input inputMode="numeric" aria-label={`${label}: ${L.a.year}`} placeholder={L.a.year} value={show(part.y)} onChange={(e) => change("y", e.target.value)} className={cn(cell, "h-12 w-full text-center tabular-nums lg:h-11")} />
      </div>
      <div className="mt-1 flex min-h-6 items-center gap-2 text-xs text-muted-foreground">
        {bad ? <span role="alert" className="font-medium text-danger">{L.a.bad}</span> : hint}
        {onToday && <button type="button" onClick={onToday} className="ml-auto h-8 rounded-full px-3 text-sm font-semibold text-foreground hover:bg-muted">{L.today}</button>}
      </div>
    </fieldset>
  );
}
const tag = (l: string) => (l === "bn" ? "bn-BD" : "en-GB");
/** Written out: a server and a browser may spell a month differently. */
const MONTHS = { bn: "জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর".split(" "), en: "January February March April May June July August September October November December".split(" ") };
const monthName = (m: number, l: "bn" | "en") => MONTHS[l][m];
const dayName = (a: Ymd, l: string) => new Intl.DateTimeFormat(tag(l), { weekday: "long", timeZone: "UTC" }).format(Date.UTC(a.y, a.m, a.d));

/** Exact age for forms, a job's limit with its last day, the time between two dates, and a date some days on. */
export function AgeTool({ locale, L }: Props) {
  const T = L.a;
  // The key is the old calculator's: what was typed there comes along.
  const [kept, set, ready] = useStored<State>("nd.tools.age.v1", first, ok);
  const s = { ...first, ...kept };
  const [today, setToday] = useState("");
  useEffect(() => queueMicrotask(() => setToday(todayDhaka())), []);
  const put = <K extends keyof State>(k: K, v: State[K]) => set((x) => ({ ...first, ...x, [k]: v }));
  const { n, bare } = numbers(locale);
  const dateText = (a: Ymd) => fill(T.date, { d: bare(a.d), m: monthName(a.m, locale), y: locale === "bn" ? toBanglaDigits(a.y) : a.y });
  const long = (x: { years: number; months: number; days: number }) => fill(T.full, { y: n(x.years), m: n(x.months), d: n(x.days) });

  const now = parseYmd(today);
  const birth = parseYmd(s.dob);
  const on = parseYmd(s.on) ?? now;
  const age = birth && on ? ageBetween(birth, on) : null;
  const [lo, hi] = [val(s.min), val(s.max)];
  const lim = birth && age && (lo !== null || hi !== null) ? { fits: withinLimit(age, lo, hi), days: limitDays(birth, lo, hi), young: lo !== null && age.years < lo } : null;
  const nb = birth && now && ageBetween(birth, now) ? nextBirthday(birth, now) : null;

  let result: Result | null = null;
  let sentence: string | undefined;
  if (s.mode === "age" && birth && on) {
    if (age) {
      result = { label: T.age, value: long(age), lines: [[T.total, n(age.totalDays)], [T.weeks, n(Math.floor(age.totalDays / 7))], [T.hours, n(age.totalDays * 24)]] };
      sentence = fill(T.sentence, { date: dateText(on), age: long(age) });
    } else result = { label: T.age, value: "—", bad: true, lines: [[T.future, ""]] };
  } else if (s.mode === "between") {
    let [a, b] = [parseYmd(s.from), parseYmd(s.to)];
    if (a && b) {
      if (Date.UTC(a.y, a.m, a.d) > Date.UTC(b.y, b.m, b.d)) [a, b] = [b, a];
      const x = ageBetween(a, s.incl ? addTo(b, { days: 1 }) : b)!;
      result = { label: T.between, value: `${n(x.totalDays)} ${T.days}`, lines: [["=", long(x)], [T.weeks, `${n(Math.floor(x.totalDays / 7))} + ${n(x.totalDays % 7)} ${T.days}`]] };
    }
  } else if (s.mode === "add") {
    const a = parseYmd(s.start) ?? now;
    const k = s.way === "later" ? 1 : -1;
    const by = { years: k * Math.min(500, val(s.y) ?? 0), months: k * Math.min(6000, val(s.m) ?? 0), days: k * Math.min(200000, Math.round(val(s.d) ?? 0)) };
    if (a && (by.years || by.months || by.days)) {
      const r = addTo(a, { years: Math.round(by.years), months: Math.round(by.months), days: by.days });
      result = { label: T.result, value: dateText(r), lines: [[T.weekday, dayName(r, locale)]] };
    }
  }

  return (
    <Frame
      L={L} ready={ready && !!today} result={result} copy={sentence}
      choices={<Pick label={T.mode} value={s.mode} options={MODES.map((m) => [m, T[m]] as const)} onChange={(m) => put("mode", m)} />}
      aside={
        s.mode === "age" && age && birth && on ? (
          <>
            {lim && (
              <section data-limit={lim.fits ? "ok" : lim.young ? "young" : "old"} className={cn(card, "flex gap-3 p-4 text-sm leading-relaxed")}>
                {lim.fits ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" /> : <CircleAlert className="mt-0.5 size-5 shrink-0 text-danger" />}
                <div>
                  <p className="font-semibold">{lim.fits ? T.ok : lim.young ? fill(T.young, { date: dateText(lim.days.from!) }) : fill(T.old, { date: dateText(lim.days.to!) })}</p>
                  {lim.fits && lim.days.to && <p className="text-muted-foreground">{fill(T.last, { date: dateText(lim.days.to), n: long(ageBetween(on, lim.days.to)!) })}</p>}
                </div>
              </section>
            )}
            <section className={cn(card, "flex flex-col gap-2.5 p-4 text-sm")}>
              <p className="flex gap-3"><CalendarDays className="size-5 shrink-0 text-muted-foreground" />{fill(T.born, { day: dayName(birth, locale) })}</p>
              {nb && <p className="flex gap-3"><Cake className="size-5 shrink-0 text-muted-foreground" />{nb.inDays ? fill(T.next, { date: dateText(nb.date), n: n(nb.inDays) }) : T.bday}</p>}
              {sentence && (
                <div className="flex items-start gap-2 border-t border-border pt-2.5">
                  <p className="min-w-0 flex-1"><span className="block text-xs text-muted-foreground">{T.copySentence}</span><span data-sentence>{sentence}</span></p>
                  <button type="button" onClick={() => copyText(sentence!, L)} aria-label={L.copy} title={L.copy} className={iconBtn}><Copy className="size-4" /></button>
                </div>
              )}
            </section>
          </>
        ) : null
      }
    >
      {s.mode === "age" && (
        <>
          <section className={cn(grid, "xl:grid-cols-2")}>
            <DateIn {...{ locale, L }} name="dob" label={T.dob} value={s.dob} onChange={(v) => put("dob", v)} />
            <DateIn {...{ locale, L }} name="on" label={T.on} hint={T.onHint} value={s.on || today} onChange={(v) => put("on", v)} onToday={() => put("on", "")} />
          </section>
          <section className={cn(card, "p-4 sm:p-5")}>
            <h2 className="text-sm font-semibold">{T.limit}</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {LIMITS.map(([k, a, b]) => <button key={k} type="button" aria-pressed={s.min === a && s.max === b} onClick={() => set((x) => ({ ...first, ...x, min: a, max: b }))} className={chip}>{T[k]}</button>)}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Num name="min" label={T.min} value={s.min} onChange={(v) => put("min", v)} unit={T.years} />
              <Num name="max" label={T.max} value={s.max} onChange={(v) => put("max", v)} unit={T.years} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{T.limitNote}</p>
          </section>
        </>
      )}
      {s.mode === "between" && (
        <>
          <section className={grid}>
            <DateIn {...{ locale, L }} name="from" label={T.from} value={s.from} onChange={(v) => put("from", v)} onToday={() => put("from", today)} />
            <DateIn {...{ locale, L }} name="to" label={T.to} value={s.to} onChange={(v) => put("to", v)} onToday={() => put("to", today)} />
          </section>
          <label className="inline-flex min-h-10 items-center gap-2 self-start px-1 text-sm font-medium"><input type="checkbox" checked={s.incl} onChange={(e) => put("incl", e.target.checked)} className="size-5 accent-foreground" /> {T.incl}</label>
        </>
      )}
      {s.mode === "add" && (
        <>
          <section className={grid}>
            <DateIn {...{ locale, L }} name="start" label={T.from} value={s.start || today} onChange={(v) => put("start", v)} onToday={() => put("start", today)} />
            <div className="flex flex-col justify-end sm:pb-7"><Pick label={T.add} value={s.way} options={[["later", T.later], ["before", T.before]]} onChange={(w) => put("way", w)} /></div>
          </section>
          <section className={cn(card, "grid grid-cols-3 gap-3 p-4 sm:p-5")}>
            <Num name="y" label={T.years} value={s.y} onChange={(v) => put("y", v)} />
            <Num name="m" label={T.months} value={s.m} onChange={(v) => put("m", v)} />
            <Num name="d" label={T.days} value={s.d} onChange={(v) => put("d", v)} />
          </section>
          <div className="flex flex-wrap gap-2">{[7, 15, 30, 90].map((d) => <button key={d} type="button" className={cn(softBtn, "bg-card")} onClick={() => set((x) => ({ ...first, ...x, y: "", m: "", d: String(d) }))}>{n(d)} {T.days}</button>)}</div>
        </>
      )}
      <p className={note}>{L.saved}</p>
    </Frame>
  );
}

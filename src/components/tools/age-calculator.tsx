"use client";

import { Cake, CalendarCheck, CircleAlert, CircleCheck } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";

import { ageBetween, nextBirthday, parseYmd, withinLimit } from "@/lib/tools/age";
import { BN_WEEKDAYS } from "@/lib/tools/bangla-date";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { field, Label, panel, Stat, todayDhaka } from "./ui";

const EN_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const KEY = "nd.tools.age.v1";

/** Exact age on any date, next birthday, and a job age-limit check. Nothing leaves the browser. */
export function AgeCalculator({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const A = t.age;
  const [dob, setDob] = useState("");
  const [on, setOn] = useState("");
  const [min, setMin] = useState("18");
  const [max, setMax] = useState("32");
  const [today, setToday] = useState("");
  useEffect(() => {
    queueMicrotask(() => {
      setToday(todayDhaka());
      try {
        const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as { dob?: string; min?: string; max?: string };
        if (v.dob) setDob(v.dob);
        if (v.min) setMin(v.min);
        if (v.max) setMax(v.max);
      } catch {}
    });
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ dob, min, max }));
    } catch {}
  }, [dob, min, max]);

  const n = (v: number) => formatNumber(v, locale);
  const birth = parseYmd(dob);
  const target = parseYmd(on || today);
  const age = useMemo(() => (birth && target ? ageBetween(birth, target) : null), [birth, target]);
  const nb = birth && target ? nextBirthday(birth, target) : null;
  const weekday = birth ? new Date(Date.UTC(birth.y, birth.m, birth.d)).getUTCDay() : null;
  const lo = min.trim() ? Number(min) : null;
  const hi = max.trim() ? Number(max) : null;
  const fits = age ? withinLimit(age, lo, hi) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <section className={cn(panel, "flex flex-col gap-4")}>
        <div>
          <Label htmlFor="age-dob">{A.dob}</Label>
          <input id="age-dob" type="date" value={dob} max={on || today || undefined} onChange={(e) => setDob(e.target.value)} className={field} />
        </div>
        <div>
          <Label htmlFor="age-on" hint={A.onHint}>
            {A.on}
          </Label>
          <div className="flex gap-2">
            <input id="age-on" type="date" value={on} onChange={(e) => setOn(e.target.value)} className={field} />
            <button type="button" onClick={() => setOn("")} className="h-11 shrink-0 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-muted">
              {A.today}
            </button>
          </div>
        </div>
        <fieldset className="rounded-2xl bg-muted/60 p-3">
          <legend className="px-1 text-sm font-semibold">{A.limit}</legend>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-muted-foreground">
              {A.min}
              <input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, "").slice(0, 2))} className={cn(field, "mt-1")} />
            </label>
            <label className="text-xs text-muted-foreground">
              {A.max}
              <input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, "").slice(0, 2))} className={cn(field, "mt-1")} />
            </label>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{A.limitNote}</p>
        </fieldset>
      </section>

      <section className={cn(panel, "flex flex-col gap-4")} aria-live="polite">
        {birth && target && !age && (
          <p className="flex items-center gap-2 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            <CircleAlert className="size-4" /> {A.future}
          </p>
        )}
        {!age ? (
          <div className="grid flex-1 place-items-center py-10 text-center text-muted-foreground">
            <Cake className="mx-auto size-10 opacity-40" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Stat big value={n(age.years)} label={A.years} />
              <Stat big value={n(age.months)} label={A.months} />
              <Stat big value={n(age.days)} label={A.days} />
            </div>
            {fits !== null && (lo !== null || hi !== null) && (
              <p className={cn("flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold", fits ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
                {fits ? <CircleCheck className="size-5" /> : <CircleAlert className="size-5" />} {fits ? A.ok : A.notOk}
              </p>
            )}
            <div className="grid grid-cols-3 gap-2">
              <Stat value={n(age.totalDays)} label={`${A.total} ${A.days}`} />
              <Stat value={n(Math.floor(age.totalDays / 7))} label={`${A.total} ${A.weeks}`} />
              <Stat value={n(age.totalDays * 24)} label={A.hours} />
            </div>
            <ul className="flex flex-col gap-2 text-sm">
              {weekday !== null && (
                <li className="flex items-center gap-2">
                  <CalendarCheck className="size-4 text-muted-foreground" /> {A.born.replace("{day}", locale === "bn" ? BN_WEEKDAYS[weekday] : EN_WEEKDAYS[weekday])}
                </li>
              )}
              {nb && (
                <li className="flex items-center gap-2">
                  <Cake className="size-4 text-muted-foreground" /> {nb.inDays === 0 ? A.nextToday : A.next.replace("{n}", n(nb.inDays)).replace("{age}", n(nb.turning))}
                </li>
              )}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

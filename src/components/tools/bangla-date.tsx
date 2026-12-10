"use client";

import { useEffect, useState } from "react";

import { toBanglaDigits } from "@/lib/tools/amount-words";
import { BN_MONTHS, BN_MONTHS_EN, BN_SEASONS, BN_SEASONS_EN, BN_WEEKDAYS, fromBangla, monthLength, toBangla } from "@/lib/tools/bangla-date";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { field, Label, panel, Segmented, todayDhaka } from "./ui";

const EN_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const BN_G_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const DAYS: { m: number; d: number; bn: string; en: string }[] = [
  { m: 1, d: 21, bn: "আন্তর্জাতিক মাতৃভাষা দিবস", en: "International Mother Language Day" },
  { m: 2, d: 26, bn: "স্বাধীনতা দিবস", en: "Independence Day" },
  { m: 3, d: 14, bn: "পহেলা বৈশাখ", en: "Pohela Boishakh" },
  { m: 11, d: 16, bn: "বিজয় দিবস", en: "Victory Day" },
];

/** Bangla calendar ⇄ Gregorian, with season, weekday and the fixed national days. */
export function BanglaDate({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const B = t.bdate;
  const bn = locale === "bn";
  const [mode, setMode] = useState<"toBn" | "toEn">("toBn");
  const [g, setG] = useState("");
  const [by, setBy] = useState(1433);
  const [bm, setBm] = useState(0);
  const [bd, setBd] = useState(1);
  useEffect(() => {
    queueMicrotask(() => {
      const today = todayDhaka();
      setG(today);
      const [y, m, d] = today.split("-").map(Number);
      const b = toBangla(y, m - 1, d);
      setBy(b.year);
      setBm(b.month);
      setBd(b.day);
    });
  }, []);
  const n = (v: number) => (bn ? toBanglaDigits(v) : String(v));
  const parts = g.split("-").map(Number);
  const b = parts.length === 3 && parts.every(Number.isFinite) ? toBangla(parts[0], parts[1] - 1, parts[2]) : null;
  const back = fromBangla(by, bm, Math.min(bd, monthLength(by, bm)));
  const backWeekday = new Date(Date.UTC(back.year, back.month, back.day)).getUTCDay();

  const big = (main: string, sub: string[]) => (
    <div className="rounded-3xl bg-foreground p-6 text-background">
      <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{B.result}</p>
      <p className="mt-2 font-display text-3xl font-bold leading-tight sm:text-4xl">{main}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {sub.map((s) => (
          <span key={s} className="rounded-full bg-background/15 px-3 py-1 text-sm font-semibold">
            {s}
          </span>
        ))}
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Segmented label={B.result} value={mode} onChange={setMode} options={[{ id: "toBn", label: B.toBn }, { id: "toEn", label: B.toEn }]} />
      <section className={cn(panel, "flex flex-col gap-4")} aria-live="polite">
        {mode === "toBn" ? (
          <>
            <div>
              <Label htmlFor="bd-g">{B.gDate}</Label>
              <div className="flex gap-2">
                <input id="bd-g" type="date" value={g} onChange={(e) => setG(e.target.value)} className={field} />
                <button type="button" onClick={() => setG(todayDhaka())} className="h-11 shrink-0 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-muted">
                  {B.today}
                </button>
              </div>
            </div>
            {b &&
              big(bn ? `${n(b.day)} ${BN_MONTHS[b.month]} ${n(b.year)} বঙ্গাব্দ` : `${b.day} ${BN_MONTHS_EN[b.month]} ${b.year} BS`, [
                `${B.weekday}: ${bn ? BN_WEEKDAYS[b.weekday] : EN_WEEKDAYS[b.weekday]}`,
                `${B.season}: ${bn ? BN_SEASONS[b.season] : BN_SEASONS_EN[b.season]}`,
              ])}
          </>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label htmlFor="bd-d">{B.day}</Label>
                <select id="bd-d" value={bd} onChange={(e) => setBd(Number(e.target.value))} className={field}>
                  {Array.from({ length: monthLength(by, bm) }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {n(i + 1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="bd-m">{B.month}</Label>
                <select id="bd-m" value={bm} onChange={(e) => setBm(Number(e.target.value))} className={field}>
                  {BN_MONTHS.map((m, i) => (
                    <option key={m} value={i}>
                      {bn ? m : BN_MONTHS_EN[i]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="bd-y">{B.year}</Label>
                <input id="bd-y" type="number" min={1300} max={1600} value={by} onChange={(e) => setBy(Math.max(1300, Math.min(1600, Number(e.target.value) || 1433)))} className={field} />
              </div>
            </div>
            {big(bn ? `${n(back.day)} ${BN_G_MONTHS[back.month]} ${n(back.year)}` : `${back.day} ${EN_MONTHS[back.month]} ${back.year}`, [
              `${B.weekday}: ${bn ? BN_WEEKDAYS[backWeekday] : EN_WEEKDAYS[backWeekday]}`,
              `${B.season}: ${bn ? BN_SEASONS[Math.floor(bm / 2)] : BN_SEASONS_EN[Math.floor(bm / 2)]}`,
            ])}
          </>
        )}
      </section>
      <section className={panel}>
        <h2 className="mb-3 font-bold">{B.days}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {DAYS.map((d) => {
            const x = toBangla(2026, d.m, d.d);
            return (
              <li key={d.en} className="rounded-2xl bg-muted/70 px-4 py-3">
                <p className="font-semibold">{bn ? d.bn : d.en}</p>
                <p className="text-sm text-muted-foreground">
                  {bn ? `${n(d.d)} ${BN_G_MONTHS[d.m]} = ${n(x.day)} ${BN_MONTHS[x.month]}` : `${d.d} ${EN_MONTHS[d.m]} = ${x.day} ${BN_MONTHS_EN[x.month]}`}
                </p>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">{B.note}</p>
      </section>
    </div>
  );
}

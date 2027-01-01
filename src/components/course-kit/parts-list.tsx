"use client";

import { useState } from "react";

import { AppList, AppRow } from "@/components/course-kit/app-list";
import { Check, Loader2, Lock } from "@/components/icons";
import { MAX_SETS } from "@/lib/course-kit/own-exam";
import { askedWorth, PARTS_ASKED, type PartsAsked } from "@/lib/course-kit/parts-set";
import type { SetRow } from "@/lib/course-kit/sets";
import { CENTRE } from "@/lib/i18n/exam-centre";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { PARTS_TEXT } from "@/lib/i18n/parts";
import { cn } from "@/lib/utils";

import { useStartPaper } from "./board-check";
import { useCourseMe } from "./me";
import { EnrolButton } from "./pro-gate";

const chip = (on: boolean) => cn("inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm font-semibold transition active:scale-95", on ? "border-foreground bg-foreground text-background" : "border-border bg-card");

/** Questions in written parts to choose from: one at a touch, or several ticked and begun together; all their parts, or half of them. */
export function PartsList({ rows, worth, locale }: { rows: SetRow[]; worth: number; locale: Locale }) {
  const t = PARTS_TEXT[locale];
  const c = CENTRE[locale];
  const n = (x: number) => formatNumber(x, locale);
  const { me, enrolled, setLocked } = useCourseMe();
  const { start, busy, err } = useStartPaper(locale);
  const [picked, setPicked] = useState<string[]>([]);
  const [asked, setAsked] = useState<PartsAsked>("all");
  const go = (id: string, slugs: string[], title?: string) => void start(id, { same: slugs, minutes: null, show: "each", asked, ...(title ? { title: title.slice(0, 60) } : {}) });
  const chosen = rows.filter((r) => picked.includes(r.slug));
  return (
    <div data-parts-list>
      {enrolled === false ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-4"><p className="text-[15px]">{t.enrol}</p><EnrolButton locale={locale} className="bg-go text-white" /></div>
      ) : <div role="group" aria-label={t.which1} className="mb-3 flex flex-wrap items-center gap-1.5">
        {PARTS_ASKED.map((a) => <button key={a} type="button" aria-pressed={asked === a} onClick={() => setAsked(a)} className={chip(asked === a)}>{a === "all" ? t.askedAll : t.asked[a]}</button>)}
      </div>}
      <AppList cols>
        {rows.map((r) => {
          const got = me?.lessons[r.key];
          const shut = enrolled === false || setLocked(r.n);
          const on = picked.includes(r.slug);
          return (
            <AppRow
              key={r.slug}
              lead={
                <button type="button" role="checkbox" aria-checked={on} aria-label={t.pick.replace("{x}", r.title)} disabled={shut || (!on && picked.length >= MAX_SETS)} onClick={() => setPicked((p) => (on ? p.filter((x) => x !== r.slug) : [...p, r.slug]))} className="-m-2 grid size-11 shrink-0 place-items-center disabled:opacity-40">
                  <span className={cn("grid size-6 place-items-center rounded-lg border-2 transition", on ? "border-foreground bg-foreground text-background" : "border-border")}>{on && <Check className="size-4" />}</span>
                </button>
              }
              title={r.title}
              sub={`${c.levels[r.level]}${got ? ` · ${n(got.best)}/${n(got.total)}` : ""}`}
              trail={
                shut ? <Lock className="size-4 shrink-0 text-muted-foreground" aria-label="Pro" /> : (
                  <button type="button" data-start={r.slug} disabled={!!busy} aria-label={`${r.title}: ${c.begin}`} onClick={() => go(r.slug, [r.slug], r.title)} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold transition active:scale-95 disabled:opacity-60">
                    {busy === r.slug && <Loader2 className="size-4 animate-spin" />}{got ? c.again : t.begin}
                  </button>
                )
              }
            />
          );
        })}
      </AppList>
      {err && <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm">{err}</p>}
      {chosen.length > 0 && (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 mt-3 flex items-center justify-between gap-3 rounded-full border border-border bg-card py-1.5 pl-5 pr-1.5 shadow-float sm:bottom-20">
          <p aria-live="polite" className="text-[15px] font-bold">{c.total.replace("{q}", n(chosen.length)).replace("{m}", n(chosen.length * askedWorth(worth, asked)))}</p>
          <button type="button" data-start-picked disabled={!!busy} onClick={() => go("picked", chosen.map((r) => r.slug))} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-go px-5 text-[15px] font-semibold text-white transition active:scale-95 disabled:opacity-60">
            {busy === "picked" && <Loader2 className="size-4 animate-spin" />}{t.begin}
          </button>
        </div>
      )}
    </div>
  );
}

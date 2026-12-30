"use client";

import { useState } from "react";

import type { DailyText } from "@/lib/i18n/daily-studio";
import type { Lang, Result } from "@/lib/tools/daily/typing";

import { fill } from "../../base/parts";

export const time = (ms: number, n: (v: number) => string) => {
  const s = Math.round(ms / 1000);
  return `${n(Math.floor(s / 60))}:${s % 60 < 10 ? n(0) : ""}${n(s % 60)}`;
};

export function Numbers({ T, n, r }: { T: DailyText["type"]; n: (v: number) => string; r: Result }) {
  return (
    <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
      {[[T.wpm, n(Math.round(r.wpm))], [T.right_, `${n(r.accuracy)}%`], [T.slips, `${n(r.slips)}%`]].map(([label, v]) => (
        <div key={label} className="rounded-xl border border-border p-3">
          <dd className="font-display text-2xl font-bold tabular-nums">{v}</dd>
          <dt className="text-xs text-muted-foreground">{label}</dt>
        </div>
      ))}
    </dl>
  );
}

export function Mistakes({ T, n, lang, r }: { T: DailyText["type"]; n: (v: number) => string; lang: Lang; r: Result }) {
  const [all, setAll] = useState(false);
  if (!r.mistakes.length) return null;
  const shown = all ? r.mistakes : r.mistakes.slice(0, 12);
  return (
    <div className="mt-4">
      <h3 className="mb-2 text-sm font-semibold">{T.mistakes}</h3>
      <ul className="flex flex-wrap gap-2" data-mistakes>
        {shown.map((m, i) => (
          <li key={i} className="rounded-xl border border-border px-3 py-1.5 text-sm">
            {m.want && <span lang={lang} className="font-semibold">{m.want}</span>} {m.got && <span lang={lang} className="text-danger line-through">{m.got}</span>} {(!m.want || !m.got) && <span className="text-xs text-muted-foreground">{m.want ? T.missed : T.extra}</span>}
          </li>
        ))}
        {shown.length < r.mistakes.length && <li><button type="button" onClick={() => setAll(true)} className="h-9 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:bg-muted">{fill(T.more, { n: n(r.mistakes.length - shown.length) })}</button></li>}
      </ul>
    </div>
  );
}

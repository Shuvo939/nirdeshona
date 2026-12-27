"use client";

import { useState } from "react";

import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import type { WritingProgress } from "@/lib/writing";

/** How the marks moved over the last checks, and the mistakes that keep coming back. Counted, no AI. */
export function ProgressCard({ lang, data }: { lang: Locale; data: WritingProgress }) {
  const T = toolText(lang).writing;
  const n = (v: number) => formatNumber(v, lang);
  const [at, setAt] = useState(data.points.length - 1);
  if (data.points.length < 2) return null;
  const W = 300;
  const H = 90;
  const x = (i: number) => 8 + (i * (W - 16)) / (data.points.length - 1);
  const y = (p: number) => H - 8 - (p / 100) * (H - 16);
  const now = data.points[Math.min(at, data.points.length - 1)];
  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft" data-writing-progress>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-bold">{T.progress}</h3>
        <p className="text-sm tabular-nums" aria-live="polite">
          <span className="text-muted-foreground">{formatDate(now.at, lang)}</span> <span className="font-bold">{n(now.pct)}%</span>
        </p>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">{T.progressHint.replace("{n}", n(data.points.length))}</p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${T.progress}: ${data.points.map((p) => `${p.pct}%`).join(", ")}`}
        className="mt-3 w-full touch-pan-y"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setAt(Math.max(0, Math.min(data.points.length - 1, Math.round((((e.clientX - r.left) / r.width) * W - 8) / ((W - 16) / (data.points.length - 1))))));
        }}
      >
        {[0, 50, 100].map((p) => (
          <line key={p} x1="0" x2={W} y1={y(p)} y2={y(p)} className="stroke-border" strokeWidth="1" />
        ))}
        <polyline points={data.points.map((p, i) => `${x(i)},${y(p.pct)}`).join(" ")} fill="none" className="stroke-foreground" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(Math.min(at, data.points.length - 1))} cy={y(now.pct)} r="4.5" className="fill-foreground stroke-card" strokeWidth="2" />
      </svg>
      {data.mistakes.length > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          <h4 className="text-sm font-semibold">{T.repeated}</h4>
          <ul className="mt-2 space-y-1.5 text-sm">
            {data.mistakes.map((m) => (
              <li key={m.key} className="flex justify-between gap-3">
                <span>{T.mistakes[m.key]}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">{T.times.replace("{n}", n(m.n))}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

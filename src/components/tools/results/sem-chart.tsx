"use client";

import type { ResultToolText } from "@/lib/i18n/result-tools";
import type { Point } from "@/lib/tools/results/uni";

/**
 * The GPA of each semester as a column, the CGPA as a line over them, on one axis. The numbers are also in the
 * list of semesters; here a column says its own when it is pointed at or reached with the keyboard.
 */
export function SemChart({ points, top, L, two, nameOf, short }: { points: Point[]; top: number; L: ResultToolText; two: (v: number) => string; nameOf: (p: Point) => string; short: (p: Point) => string }) {
  const at = (v: number) => (v / top) * 100;
  const x = (i: number) => ((i + 0.5) / points.length) * 100;
  const roomy = points.length <= 8;
  const lines = Array.from({ length: Math.floor(top) }, (_, i) => i + 1);
  return (
    <figure aria-label={L.semChart}>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-hidden>
        <span className="flex items-center gap-1.5"><span className="h-3 w-2.5 rounded-sm bg-foreground/20" /> {L.barGpa}</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-success" /> {L.lineCgpa}</span>
      </div>
      <div className="relative ml-5 mt-4 h-36">
        {lines.map((v) => (
          <div key={v} aria-hidden className="absolute inset-x-0 border-t border-border/70" style={{ bottom: `${at(v)}%` }}>
            <span className="absolute -left-5 -top-2 text-[0.7rem] tabular-nums text-muted-foreground">{two(v).slice(0, 1)}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex border-b border-foreground/30">
          {points.map((p, i) => (
            <div key={p.sem.id} tabIndex={0} role="img" aria-label={`${nameOf(p)}: ${p.gpa === null ? "" : `${L.barGpa} ${two(p.gpa)}, `}${L.lineCgpa} ${two(p.cgpa)}`} className="group relative flex flex-1 items-end justify-center outline-none hover:bg-foreground/[0.04] focus-visible:bg-foreground/[0.06]">
              <div className="w-3/5 max-w-6 rounded-t bg-foreground/20 transition-[height] group-hover:bg-foreground/30" style={{ height: `${at(p.gpa ?? 0)}%` }} />
              <div className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-xl border border-border bg-card px-3 py-2 text-xs group-hover:block group-focus-visible:block ${i < points.length / 3 ? "left-0" : i >= (points.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2"}`}>
                <b className="block font-semibold">{nameOf(p)}</b>
                {p.gpa !== null && <span className="block tabular-nums text-muted-foreground">{L.barGpa} {two(p.gpa)}</span>}
                <span className="block tabular-nums text-muted-foreground">{L.lineCgpa} {two(p.cgpa)}</span>
              </div>
            </div>
          ))}
        </div>
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible text-success">
          <polyline fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" points={points.map((p, i) => `${x(i)},${100 - at(p.cgpa)}`).join(" ")} />
        </svg>
        {points.map((p, i) => <span key={p.sem.id} aria-hidden className="pointer-events-none absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-success ring-2 ring-card" style={{ left: `${x(i)}%`, bottom: `${at(p.cgpa)}%` }} />)}
      </div>
      <div className="ml-5 mt-1 flex" aria-hidden>
        {points.map((p, i) => <span key={p.sem.id} className="flex-1 text-center text-[0.7rem] tabular-nums text-muted-foreground">{roomy || i % 2 === 0 ? short(p) : ""}</span>)}
      </div>
    </figure>
  );
}

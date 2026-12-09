"use client";

import { Plus, RotateCcw, X } from "lucide-react";
import { useMemo, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cgpa, combineCgpa, UGC_BANDS } from "@/lib/tools/grades";
import { cn } from "@/lib/utils";

type Row = { id: number; name: string; credit: string; letter: string };

const field = "h-11 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none transition focus:border-foreground";
const num = (v: string) => {
  const x = Number(v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))));
  return v.trim() && Number.isFinite(x) ? x : null;
};
const start = (): Row[] => Array.from({ length: 5 }, (_, i) => ({ id: i + 1, name: "", credit: "3", letter: "" }));

/** Semester GPA and overall CGPA on the UGC 4.00 scale. */
export function CgpaCalculator({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const [rows, setRows] = useState<Row[]>(start);
  const [prev, setPrev] = useState({ cgpa: "", credits: "" });
  const f = (v: number) => formatNumber(v.toFixed(2), locale);

  const semester = useMemo(
    () =>
      cgpa(
        rows.flatMap((r) => {
          const credit = num(r.credit);
          const band = UGC_BANDS.find((b) => b.letter === r.letter);
          return credit && band ? [{ credit, point: band.point }] : [];
        }),
      ),
    [rows],
  );
  const before = useMemo(() => {
    const c = num(prev.cgpa);
    const cr = num(prev.credits);
    return c !== null && cr && c >= 0 && c <= 4 ? { cgpa: c, credits: cr } : null;
  }, [prev]);
  const total = combineCgpa(before, semester);
  const set = (id: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <div className="hidden gap-2 px-1 text-xs font-semibold text-muted-foreground sm:flex">
          <span className="flex-1">{t.course}</span>
          <span className="w-20 text-center">{t.credit}</span>
          <span className="w-24 text-center">{t.grade}</span>
          <span className="w-9" />
        </div>
        <ul className="mt-2 flex flex-col gap-2">
          {rows.map((r, i) => {
            const label = r.name || t.courseN.replace("{n}", formatNumber(i + 1, locale));
            return (
              <li key={r.id} className="flex items-center gap-2">
                <input value={r.name} onChange={(e) => set(r.id, { name: e.target.value })} placeholder={label} aria-label={t.course} className={cn(field, "min-w-0 flex-1")} />
                <input inputMode="decimal" value={r.credit} onChange={(e) => set(r.id, { credit: e.target.value })} aria-label={`${label} — ${t.credit}`} className={cn(field, "w-20 text-center")} />
                <select value={r.letter} onChange={(e) => set(r.id, { letter: e.target.value })} aria-label={`${label} — ${t.grade}`} className={cn(field, "w-24")}>
                  <option value="">—</option>
                  {UGC_BANDS.map((b) => (
                    <option key={b.letter} value={b.letter}>
                      {b.letter} ({b.point.toFixed(2)})
                    </option>
                  ))}
                </select>
                <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} disabled={rows.length <= 1} aria-label={t.remove} className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted disabled:opacity-30">
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setRows((rs) => [...rs, { id: Math.max(0, ...rs.map((x) => x.id)) + 1, name: "", credit: "3", letter: "" }])} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted">
            <Plus className="size-4" /> {t.addRow}
          </button>
          <button
            type="button"
            onClick={() => {
              setRows(start());
              setPrev({ cgpa: "", credits: "" });
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-muted-foreground hover:bg-muted"
          >
            <RotateCcw className="size-4" /> {t.reset}
          </button>
        </div>
        <fieldset className="mt-6 grid gap-3 rounded-2xl bg-muted/60 p-4 sm:grid-cols-2">
          <legend className="sr-only">{t.previous}</legend>
          <p className="text-sm font-semibold sm:col-span-2">{t.previous}</p>
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">{t.previousCgpa}</span>
            <input inputMode="decimal" value={prev.cgpa} onChange={(e) => setPrev({ ...prev, cgpa: e.target.value })} placeholder="3.50" className={field} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">{t.previousCredits}</span>
            <input inputMode="decimal" value={prev.credits} onChange={(e) => setPrev({ ...prev, credits: e.target.value })} placeholder="60" className={field} />
          </label>
        </fieldset>
        <p className="mt-4 text-xs text-muted-foreground">{t.ugcNote}</p>
      </section>

      <aside className="flex flex-col gap-6">
        <section className="rounded-3xl bg-foreground p-6 text-background shadow-soft lg:sticky lg:top-24" aria-live="polite">
          <p className="text-sm font-semibold opacity-70">{before ? t.totalCgpa : t.semesterGpa}</p>
          <p className="mt-1 font-display text-6xl font-bold tabular-nums">{total ? f(total.cgpa) : "—"}</p>
          {total && (
            <p className="mt-2 text-sm opacity-70">
              {t.credits}: {formatNumber(total.credits, locale)}
            </p>
          )}
          {before && semester && (
            <p className="mt-1 text-sm opacity-70">
              {t.semesterGpa}: {f(semester.cgpa)}
            </p>
          )}
        </section>
        <section className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="text-sm font-semibold">{t.scale}</h2>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {UGC_BANDS.map((b, i) => (
                <tr key={b.letter} className="border-t border-border first:border-0">
                  <td className="py-1.5 tabular-nums text-muted-foreground">
                    {formatNumber(b.min, locale)}–{formatNumber(i === 0 ? 100 : UGC_BANDS[i - 1].min - 1, locale)}
                  </td>
                  <td className="py-1.5 font-semibold">{b.letter}</td>
                  <td className="py-1.5 text-right tabular-nums">{f(b.point)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </aside>
    </div>
  );
}

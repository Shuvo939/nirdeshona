"use client";

import { Plus, RotateCcw, X } from "lucide-react";
import { useMemo, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { bandOf, BOARD_BANDS, boardGpa } from "@/lib/tools/grades";
import { cn } from "@/lib/utils";

type Row = { id: number; name: string; mark: string; letter: string };

const field = "h-11 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none transition focus:border-foreground";
const start = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: "", mark: "", letter: "" }));

/** SSC / HSC GPA, worked out in the browser. */
export function BoardGpa({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const [by, setBy] = useState<"marks" | "grade">("marks");
  const [rows, setRows] = useState<Row[]>(() => start(6));
  const [optional, setOptional] = useState<Row>({ id: 0, name: "", mark: "", letter: "" });
  const [useOptional, setUseOptional] = useState(true);
  const n = (v: number, d = 2) => formatNumber(v.toFixed(d), locale);

  const pointOf = (r: Row): number | null => {
    if (by === "grade") return BOARD_BANDS.find((b) => b.letter === r.letter)?.point ?? null;
    if (r.mark.trim() === "") return null;
    const m = Number(r.mark.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))));
    return Number.isFinite(m) ? bandOf(m, BOARD_BANDS).point : null;
  };

  const result = useMemo(() => {
    const points = rows.map(pointOf).filter((p): p is number => p !== null);
    const opt = useOptional ? pointOf(optional) : null;
    return boardGpa(
      points.map((point) => ({ point })),
      opt === null ? null : { point: opt },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, optional, useOptional, by]);

  const set = (id: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const input = (r: Row, onChange: (p: Partial<Row>) => void, label: string) =>
    by === "marks" ? (
      <input inputMode="decimal" value={r.mark} onChange={(e) => onChange({ mark: e.target.value })} placeholder="০–১০০" aria-label={`${label} — ${t.mark}`} className={cn(field, "w-24 text-center")} />
    ) : (
      <select value={r.letter} onChange={(e) => onChange({ letter: e.target.value })} aria-label={`${label} — ${t.grade}`} className={cn(field, "w-24")}>
        <option value="">—</option>
        {BOARD_BANDS.map((b) => (
          <option key={b.letter} value={b.letter}>
            {b.letter}
          </option>
        ))}
      </select>
    );

  const badge = (r: Row) => {
    const p = pointOf(r);
    if (p === null) return <span className="w-14" />;
    const band = BOARD_BANDS.find((b) => b.point === p)!;
    return <span className={cn("w-14 text-right text-sm font-semibold tabular-nums", p === 0 && "text-danger")}>{band.letter}</span>;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
        <div className="inline-flex rounded-full bg-muted p-1 text-sm font-semibold" role="group">
          {(["marks", "grade"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={by === k} onClick={() => setBy(k)} className={cn("rounded-full px-4 py-1.5", by === k ? "bg-foreground text-background" : "text-muted-foreground")}>
              {k === "marks" ? t.byMarks : t.byGrade}
            </button>
          ))}
        </div>
        <ul className="mt-5 flex flex-col gap-2">
          {rows.map((r, i) => {
            const label = r.name || t.subjectN.replace("{n}", formatNumber(i + 1, locale));
            return (
              <li key={r.id} className="flex items-center gap-2">
                <input value={r.name} onChange={(e) => set(r.id, { name: e.target.value })} placeholder={label} aria-label={t.subject} className={cn(field, "min-w-0 flex-1")} />
                {input(r, (p) => set(r.id, p), label)}
                {badge(r)}
                <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} disabled={rows.length <= 1} aria-label={t.remove} className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted disabled:opacity-30">
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setRows((rs) => [...rs, { id: Math.max(0, ...rs.map((x) => x.id)) + 1, name: "", mark: "", letter: "" }])} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted">
            <Plus className="size-4" /> {t.addRow}
          </button>
          <button
            type="button"
            onClick={() => {
              setRows(start(6));
              setOptional({ id: 0, name: "", mark: "", letter: "" });
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-muted-foreground hover:bg-muted"
          >
            <RotateCcw className="size-4" /> {t.reset}
          </button>
        </div>

        <div className="mt-6 rounded-2xl bg-muted/60 p-4">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={useOptional} onChange={(e) => setUseOptional(e.target.checked)} /> {t.optional}
          </label>
          {useOptional && (
            <div className="mt-3 flex items-center gap-2">
              <input value={optional.name} onChange={(e) => setOptional({ ...optional, name: e.target.value })} placeholder={t.optional} aria-label={t.optional} className={cn(field, "min-w-0 flex-1")} />
              {input(optional, (p) => setOptional({ ...optional, ...p }), t.optional)}
              {badge(optional)}
              <span className="size-9 shrink-0" />
            </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">{t.optionalHint}</p>
        </div>
      </section>

      <aside className="flex flex-col gap-6">
        <section className="rounded-3xl bg-foreground p-6 text-background shadow-soft lg:sticky lg:top-24" aria-live="polite">
          <p className="text-sm font-semibold opacity-70">{t.yourGpa}</p>
          <p className="mt-1 font-display text-6xl font-bold tabular-nums">{result ? n(result.gpa) : "—"}</p>
          {result && <p className="mt-1 text-lg font-semibold">{result.letter}</p>}
          {result && result.passed && useOptional && (
            <p className="mt-3 text-sm opacity-70">
              {t.withoutOptional}: {n(result.withoutOptional)}
            </p>
          )}
          {result && !result.passed && <p className="mt-3 text-sm opacity-80">{t.failed}</p>}
        </section>
        <section className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="text-sm font-semibold">{t.scale}</h2>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {BOARD_BANDS.map((b, i) => (
                <tr key={b.letter} className="border-t border-border first:border-0">
                  <td className="py-1.5 tabular-nums text-muted-foreground">
                    {formatNumber(b.min, locale)}–{formatNumber(i === 0 ? 100 : BOARD_BANDS[i - 1].min - 1, locale)}
                  </td>
                  <td className="py-1.5 font-semibold">{b.letter}</td>
                  <td className="py-1.5 text-right tabular-nums">{n(b.point)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </aside>
    </div>
  );
}

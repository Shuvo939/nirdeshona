"use client";

import { Copy, ListChecks, Plus, Printer, RotateCcw, X } from "@/components/icons";
import { useMemo } from "react";

import { toast } from "@/components/community/toast";

import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { bandOf, BOARD_BANDS, boardGpa, marksToNext } from "@/lib/tools/grades";
import { SUBJECT_PRESETS } from "@/lib/tools/subjects";
import { cn } from "@/lib/utils";

import { useStored } from "./ui";

type Row = { id: number; name: string; mark: string; letter: string };

const field = "h-11 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none transition focus:border-foreground";
const start = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: "", mark: "", letter: "" }));

/** SSC / HSC GPA, worked out in the browser. */
export function BoardGpa({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const P = t.plan;
  const isArr = (v: unknown) => Array.isArray(v) && v.length > 0;
  const [by, setBy] = useStored<"marks" | "grade">("nd.tools.gpa.by.v1", "marks", (v) => v === "marks" || v === "grade");
  const [rows, setRows] = useStored<Row[]>("nd.tools.gpa.rows.v1", () => start(6), isArr);
  const [optional, setOptional] = useStored<Row>("nd.tools.gpa.opt.v1", { id: 0, name: "", mark: "", letter: "" }, (v) => !!v && typeof v === "object");
  const [useOptional, setUseOptional] = useStored("nd.tools.gpa.useopt.v1", true, (v) => typeof v === "boolean");
  const toNum = (v: string) => Number(v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))));
  const applyPreset = (id: string) => {
    const pr = SUBJECT_PRESETS.find((x) => x.id === id);
    if (!pr) return;
    const name = (s: [string, string]) => (locale === "bn" ? s[0] : s[1]);
    setRows(pr.subjects.map((s, i) => ({ id: i + 1, name: name(s), mark: "", letter: "" })));
    setOptional({ id: 0, name: name(pr.optional), mark: "", letter: "" });
    setUseOptional(true);
  };
  const n = (v: number, d = 2) => formatNumber(v.toFixed(d), locale);

  const pointOf = (r: Row): number | null => {
    if (by === "grade") return BOARD_BANDS.find((b) => b.letter === r.letter)?.point ?? null;
    if (r.mark.trim() === "") return null;
    const m = toNum(r.mark);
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

  const hint = (r: Row) => {
    if (by !== "marks" || !r.mark.trim()) return null;
    const nx = marksToNext(toNum(r.mark));
    return nx ? <span className="text-xs text-muted-foreground">{P.toNext.replace("{letter}", nx.letter).replace("{n}", formatNumber(nx.need, locale))}</span> : null;
  };
  const summary = () => {
    if (!result) return "";
    const lines = [...rows, ...(useOptional ? [optional] : [])].flatMap((r, i) => {
      const p = pointOf(r);
      if (p === null) return [];
      const band = BOARD_BANDS.find((b) => b.point === p)!;
      return [`${r.name || t.subjectN.replace("{n}", String(i + 1))}: ${by === "marks" ? r.mark + " · " : ""}${band.letter}`];
    });
    return [`${t.yourGpa}: ${n(result.gpa)} (${result.letter})`, ...lines, "— nirdeshona.com/tools/gpa-calculator"].join("\n");
  };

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
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-muted/60 p-3">
          <ListChecks className="size-4 shrink-0" />
          <label htmlFor="gpa-preset" className="text-sm font-semibold">
            {P.preset}
          </label>
          <select id="gpa-preset" value="" onChange={(e) => applyPreset(e.target.value)} className={cn(field, "h-10 w-auto min-w-40 flex-1")}>
            <option value="">—</option>
            {SUBJECT_PRESETS.map((x) => (
              <option key={x.id} value={x.id}>
                {locale === "bn" ? x.bn : x.en}
              </option>
            ))}
          </select>
          <p className="basis-full text-xs text-muted-foreground">{P.presetHint}</p>
        </div>
        <ul className="mt-5 flex flex-col gap-2">
          {rows.map((r, i) => {
            const label = r.name || t.subjectN.replace("{n}", formatNumber(i + 1, locale));
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <input value={r.name} onChange={(e) => set(r.id, { name: e.target.value })} placeholder={label} aria-label={t.subject} className={cn(field, "min-w-0 flex-1")} />
                {input(r, (p) => set(r.id, p), label)}
                {badge(r)}
                <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} disabled={rows.length <= 1} aria-label={t.remove} className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted disabled:opacity-30">
                  <X className="size-4" />
                </button>
                {hint(r) && <div className="basis-full pl-1">{hint(r)}</div>}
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
        <p className="mt-4 text-xs text-muted-foreground">{P.saved}</p>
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
          {result && (
            <div className="mt-5 flex flex-wrap gap-2 print:hidden">
              <button type="button" onClick={() => navigator.clipboard?.writeText(summary()).then(() => toast(P.copied))} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-background/15 px-3 text-sm font-semibold hover:bg-background/25">
                <Copy className="size-4" /> {P.copy}
              </button>
              <button type="button" onClick={() => window.print()} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-background/15 px-3 text-sm font-semibold hover:bg-background/25">
                <Printer className="size-4" /> {P.print}
              </button>
            </div>
          )}
        </section>
        <section className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="text-sm font-semibold">{t.scale}</h2>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {BOARD_BANDS.map((b, i) => (
                <tr key={b.letter} className={cn("border-t border-border first:border-0", result?.letter === b.letter && "bg-muted font-bold")}>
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

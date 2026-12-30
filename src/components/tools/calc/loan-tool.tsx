"use client";

import { useState } from "react";

import { FileDown, Printer } from "@/components/icons";
import { PdfDocument } from "@/components/pdf/pdf";
import { saveFile } from "@/lib/browser/zip";
import { dps, fixed, flatLoan, loanPlan, type LoanRow } from "@/lib/tools/calc/money";
import { cn } from "@/lib/utils";

import { fill, softBtn } from "../base/parts";
import { useStored } from "../ui";
import { card, cell, Frame, grid, note, Num, numbers, Pick, val, type Props, type Result } from "./parts";

const MODES = ["loan", "save", "fixed"] as const;
const TIMES = ["0", "1", "2", "4", "12"] as const;
type State = { mode: (typeof MODES)[number]; amount: string; monthly: string; put: string; rate: string; time: string; span: "years" | "months"; extra: string; way: "reducing" | "flat"; tax: string; times: (typeof TIMES)[number] };
const first: State = { mode: "loan", amount: "", monthly: "", put: "", rate: "", time: "", span: "years", extra: "", way: "reducing", tax: "", times: "4" };
const ok = (v: unknown) => !!v && typeof v === "object" && Object.entries(first).every(([k, x]) => typeof (v as Record<string, unknown>)[k] === typeof x) && MODES.includes((v as State).mode) && TIMES.includes((v as State).times);

/** Loan instalments with the whole plan, a flat rate shown for what it is, monthly savings and a fixed deposit. */
export function LoanTool({ locale, L }: Props) {
  const T = L.l;
  const [s, set, ready] = useStored<State>("nd.mine.loan.v1", first, ok);
  const [by, setBy] = useState<"year" | "month">("year");
  const [printing, setPrinting] = useState(false);
  const { n, tk } = numbers(locale);
  const put = (k: keyof State) => (v: string) => set((x) => ({ ...x, [k]: v }));
  const field = s.mode === "loan" ? "amount" : s.mode === "save" ? "monthly" : "put";
  const [amount, rate, time, extra, tax] = [val(s[field]), val(s.rate), val(s.time), val(s.extra) ?? 0, Math.min(100, val(s.tax) ?? 0)];
  const months = time ? Math.round(time * (s.span === "years" ? 12 : 1)) : 0;
  const can = !!amount && rate !== null && rate <= 200 && months > 0 && months <= 600;

  const plan = can && s.mode === "loan" && s.way === "reducing" ? loanPlan(amount, rate, months, extra) : null;
  const flat = can && s.mode === "loan" && s.way === "flat" ? flatLoan(amount, rate, months) : null;
  const base = plan && extra ? loanPlan(amount!, rate!, months) : null;
  const saved = can && s.mode !== "loan" ? (s.mode === "save" ? dps(amount, rate, months) : fixed(amount, rate, months, Number(s.times) as 0)) : null;
  const interest = plan?.interest ?? flat?.interest ?? 0;

  const result: Result | null = plan
    ? { label: T.emi, value: tk(plan.emi + extra), lines: [[T.interest, tk(plan.interest)], [T.total, tk(plan.total)]] }
    : flat
      ? { label: T.emi, value: tk(flat.emi), lines: [[T.interest, tk(flat.interest)], [T.total, tk(flat.total)], [T.flatReal, `${n(flat.real)}%`]] }
      : saved
        ? { label: T.get, value: tk(saved.total - (saved.interest * tax) / 100), lines: [[T.put, tk(saved.put)], [T.gain, tk(saved.interest)], ...(tax ? ([[T.taxIs, tk((saved.interest * tax) / 100)]] as [string, string][]) : [])] }
        : null;

  const rows: LoanRow[] = !plan ? [] : by === "month" ? plan.rows : Array.from({ length: Math.ceil(plan.rows.length / 12) }, (_, y) => plan.rows.slice(y * 12, y * 12 + 12).reduce((a, r) => ({ month: y + 1, pay: a.pay + r.pay, interest: a.interest + r.interest, principal: a.principal + r.principal, left: r.left })));
  const heads = [T.no, T.pay, T.principal, T.interest, T.left];
  const csv = () => plan && saveFile(`\ufeff${[heads, ...plan.rows.map((r) => [r.month, ...[r.pay, r.principal, r.interest, r.left].map((v) => v.toFixed(2))])].map((r) => r.join(",")).join("\r\n")}`, "loan-plan.csv", "text/csv;charset=utf-8");
  const table = (list: LoanRow[], cls: string) => (
    <table className={cls}>
      <thead><tr>{heads.map((h, i) => <th key={h} scope="col" className={i ? "text-right" : "text-left"} style={i ? { textAlign: "right" } : undefined}>{h}</th>)}</tr></thead>
      <tbody>{list.map((r) => <tr key={r.month}><td>{n(r.month)}</td>{[r.pay, r.principal, r.interest, r.left].map((v, i) => <td key={i} style={{ textAlign: "right" }}>{n(v, 0)}</td>)}</tr>)}</tbody>
    </table>
  );

  return (
    <>
      {printing && plan && result && (
        <PdfDocument filename={T.plan} onDone={() => setPrinting(false)}>
          <h1>{T.plan}</h1>
          <p className="pdf-meta">{`${T.amount}: ${tk(amount!)} · ${T.rate}: ${n(rate!)}% · ${fill(T.monthN, { n: n(months) })}`}</p>
          <div className="pdf-box pdf-stat"><b>{result.label}: {result.value}</b><span>{result.lines!.map(([a, b]) => `${a}: ${b}`).join(" · ")}</span></div>
          {table(plan.rows, "pdf-table")}
          <div className="pdf-foot"><span>{T.note}</span><span>nirdeshona.com</span></div>
        </PdfDocument>
      )}
      <Frame
        L={L} ready={ready} result={result}
        choices={<Pick label={T.mode} value={s.mode} options={MODES.map((m) => [m, T[m]] as const)} onChange={(mode) => set((x) => ({ ...x, mode }))} />}
        aside={
          (plan || flat) && (
            <section className={cn(card, "p-5 text-sm")}>
              <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full"><span className="bg-foreground" style={{ flexGrow: amount! }} /><span className="bg-muted-foreground/40" style={{ flexGrow: interest }} /></div>
              <p className="mt-2 flex justify-between gap-3"><span><b className="font-semibold">{T.shareP}</b> {n((amount! / (amount! + interest)) * 100, 0)}%</span><span><b className="font-semibold">{T.shareI}</b> {n((interest / (amount! + interest)) * 100, 0)}%</span></p>
              {base && plan && base.rows.length > plan.rows.length && <p data-early className="mt-3 font-medium text-success">{fill(T.early, { n: n(base.rows.length - plan.rows.length), t: tk(base.interest - plan.interest) })}</p>}
            </section>
          )
        }
        wide={
          plan && (
            <section className={cn(card, "overflow-hidden")}>
              <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
                <h2 className="mr-auto px-1 font-semibold">{T.plan}</h2>
                <Pick label={T.plan} value={by} options={[["year", T.byYear], ["month", T.byMonth]]} onChange={setBy} />
                <button type="button" onClick={csv} className={softBtn}><FileDown className="size-4" /> CSV</button>
                <button type="button" onClick={() => setPrinting(true)} className={softBtn}><Printer className="size-4" /> {L.print}</button>
              </div>
              <div className="nd-scroll-thin max-h-[28rem] overflow-auto">{table(rows, "w-full whitespace-nowrap text-sm tabular-nums [&_td]:border-t [&_td]:border-border [&_td]:px-3 [&_td]:py-2 sm:[&_td]:px-4 [&_th]:sticky [&_th]:top-0 [&_th]:bg-card [&_th]:px-3 [&_th]:py-2 sm:[&_th]:px-4 [&_th]:font-semibold")}</div>
            </section>
          )
        }
      >
        <section className={grid}>
          <Num name="amount" label={s.mode === "save" ? T.monthly : T.amount} value={s[field]} onChange={put(field)} unit={L.taka} />
          <Num name="rate" label={T.rate} value={s.rate} onChange={put("rate")} unit="%" />
          <div className="flex items-end gap-2">
            <Num name="time" label={T.time} value={s.time} onChange={put("time")} className="flex-1" />
            <select aria-label={T.time} value={s.span} onChange={(e) => put("span")(e.target.value)} className={cn(cell, "h-12 px-3 lg:h-11")}><option value="years">{T.years}</option><option value="months">{T.months}</option></select>
          </div>
          {s.mode === "loan" && s.way === "reducing" && <Num name="extra" label={T.extra} value={s.extra} onChange={put("extra")} unit={L.taka} />}
          {s.mode === "fixed" && <label className="flex flex-col gap-1.5 text-sm font-semibold">{T.add}<select value={s.times} onChange={(e) => put("times")(e.target.value)} className={cn(cell, "h-12 px-3 font-medium lg:h-11")}>{TIMES.map((t) => <option key={t} value={t}>{T[`add${t}`]}</option>)}</select></label>}
          {s.mode !== "loan" && <Num name="tax" label={T.tax} value={s.tax} onChange={put("tax")} unit="%" />}
          {s.mode === "loan" && <div className="sm:col-span-2"><p className="mb-1.5 text-sm font-semibold">{T.way}</p><Pick label={T.way} value={s.way} options={[["reducing", T.reducing], ["flat", T.flat]]} onChange={(way) => set((x) => ({ ...x, way }))} /></div>}
        </section>
        <p className={note}>{T.note}</p>
      </Frame>
    </>
  );
}

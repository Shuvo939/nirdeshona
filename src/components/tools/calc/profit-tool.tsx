"use client";

import { costFrom, priceFor, tradeOf } from "@/lib/tools/calc/money";

import { useStored } from "../ui";
import { Frame, grid, Num, numbers, Pick, val, type Props, type Result } from "./parts";

const MODES = ["result", "price", "cost"] as const;
type State = { mode: (typeof MODES)[number]; buy: string; sell: string; qty: string; other: string; want: string };
const ok = (v: unknown) => !!v && typeof v === "object" && MODES.includes((v as State).mode) && ["buy", "sell", "qty", "other", "want"].every((k) => typeof (v as Record<string, unknown>)[k] === "string");

/** Profit or loss on a lot with its other costs, the price for a wished profit, and the cost behind a price. */
export function ProfitTool({ locale, L }: Props) {
  const T = L.t;
  const [s, set, ready] = useStored<State>("nd.mine.profit.v1", { mode: "result", buy: "", sell: "", qty: "1", other: "", want: "20" }, ok);
  const { n, tk } = numbers(locale);
  const [buy, sell, want] = [val(s.buy), val(s.sell), val(s.want)];
  const qty = val(s.qty) || 1;
  const other = val(s.other) ?? 0;
  const put = (k: keyof State) => (v: string) => set((x) => ({ ...x, [k]: v }));

  const result = ((): Result | null => {
    if (s.mode === "cost") {
      if (sell === null || want === null) return null;
      const v = costFrom(sell, want);
      return { label: T.boughtAt, value: tk(v), lines: [[T.profit, tk(sell - v)]], steps: [`${n(sell)} × ${n(100)} ÷ ${n(100 + want)} = ${n(v)}`] };
    }
    if (buy === null) return null;
    const t = { buy, other, qty };
    if (s.mode === "price") {
      if (want === null) return null;
      const v = priceFor(t, want);
      const r = tradeOf(t, v);
      return { label: T.sellAt, value: tk(v), lines: [[T.each, tk(r.each)], [T.total, tk(r.cost)], [T.inAll, tk(r.profit)]], steps: [...(other ? [`(${n(buy)} × ${n(qty)} + ${n(other)}) ÷ ${n(qty)} = ${n(r.each)}`] : []), `${n(r.each)} × ${n(100 + want)} ÷ ${n(100)} = ${n(v)}`] };
    }
    if (sell === null) return null;
    const r = tradeOf(t, sell);
    const lose = r.profit < 0;
    return {
      label: r.profit > 0 ? T.profit : lose ? T.loss : T.even, value: tk(Math.abs(r.profit)), bad: lose,
      lines: [...(r.percent !== null ? ([[T.onCost, `${n(Math.abs(r.percent))}%`]] as [string, string][]) : []), ...(r.margin !== null ? ([[T.margin, `${n(Math.abs(r.margin))}%`]] as [string, string][]) : []), [T.total, tk(r.cost)], [T.income, tk(r.income)]],
      steps: [`${n(buy)} × ${n(qty)}${other ? ` + ${n(other)}` : ""} = ${n(r.cost)}`, `${n(sell)} × ${n(qty)} = ${n(r.income)}`, `${n(r.income)} − ${n(r.cost)} = ${n(r.profit)}`],
    };
  })();

  return (
    <Frame L={L} ready={ready} result={result} choices={<Pick label={T.mode} value={s.mode} options={MODES.map((m) => [m, T[m]] as const)} onChange={(mode) => set((x) => ({ ...x, mode }))} />}>
      <section className={grid}>
        {s.mode !== "cost" && <Num name="buy" label={T.buy} value={s.buy} onChange={put("buy")} unit={L.taka} />}
        {s.mode !== "price" && <Num name="sell" label={T.sell} value={s.sell} onChange={put("sell")} unit={L.taka} />}
        {s.mode !== "result" && <Num name="want" label={s.mode === "cost" ? T.made : T.want} value={s.want} onChange={put("want")} unit="%" />}
        {s.mode !== "cost" && <><Num name="qty" label={T.qty} value={s.qty} onChange={put("qty")} /><Num name="other" label={T.other} value={s.other} onChange={put("other")} unit={L.taka} /></>}
      </section>
    </Frame>
  );
}

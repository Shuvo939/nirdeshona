"use client";

import { fill } from "../base/parts";
import { useStored } from "../ui";
import { Frame, grid, note, Num, numbers, Pick, val, type Props, type Result } from "./parts";

const MODES = ["of", "what", "change", "off", "vat"] as const;
type Mode = (typeof MODES)[number];
type State = { mode: Mode; a: string; b: string; c: string; rate: string; incl: boolean };
const first: State = { mode: "of", a: "", b: "", c: "", rate: "15", incl: false };
const ok = (v: unknown) => !!v && typeof v === "object" && MODES.includes((v as State).mode) && ["a", "b", "c", "rate"].every((k) => typeof (v as Record<string, unknown>)[k] === "string");

/** Percent of a number, what percent, rise and fall, discounts one after another, and VAT, with the working. */
export function PercentTool({ locale, L }: Props) {
  const P = L.p;
  const [s, set, ready] = useStored<State>("nd.mine.percent.v1", first, ok);
  const { n, tk } = numbers(locale);
  const [a, b, c, rate] = [val(s.a), val(s.b), val(s.c), val(s.rate)];
  const put = (k: keyof State) => (v: string) => set((x) => ({ ...x, [k]: v }));

  const result = ((): Result | null => {
    if (s.mode === "vat") {
      if (a === null || rate === null) return null;
      const net = s.incl ? a / (1 + rate / 100) : a;
      const vat = (net * rate) / 100;
      return s.incl
        ? { label: P.net, value: tk(net), lines: [[P.vatIs, tk(vat)], [P.gross, tk(a)]], steps: [`${n(a)} ÷ ${n(1 + rate / 100, 4)} = ${n(net)}`, `${n(a)} − ${n(net)} = ${n(vat)}`] }
        : { label: P.gross, value: tk(net + vat), lines: [[P.vatIs, tk(vat)], [P.net, tk(net)]], steps: [`${n(a)} × ${n(rate)} ÷ ${n(100)} = ${n(vat)}`, `${n(a)} + ${n(vat)} = ${n(a + vat)}`] };
    }
    if (a === null || b === null) return null;
    if (s.mode === "of") {
      const v = (a * b) / 100;
      return { label: fill(P.ofR, { a: n(a, 4), b: n(b, 4) }), value: n(v, 6), lines: [[P.withR, n(b + v, 6)], [P.lessR, n(b - v, 6)]], steps: [`${n(b, 4)} × ${n(a, 4)} ÷ ${n(100)} = ${n(v, 6)}`] };
    }
    if (s.mode === "what") {
      if (!b) return null;
      return { label: fill(P.whatR, { a: n(a, 4), b: n(b, 4) }), value: `${n((a / b) * 100)}%`, steps: [`${n(a, 4)} ÷ ${n(b, 4)} × ${n(100)} = ${n((a / b) * 100)}%`] };
    }
    if (s.mode === "change") {
      if (!a) return null;
      const v = ((b - a) / a) * 100;
      return { label: v > 0 ? P.up : v < 0 ? P.down : P.same, value: `${n(Math.abs(v))}%`, lines: [[P.diff, n(Math.abs(b - a), 4)]], steps: [`${n(b, 4)} − ${n(a, 4)} = ${n(b - a, 4)}`, `${n(b - a, 4)} ÷ ${n(a, 4)} × ${n(100)} = ${n(v)}%`] };
    }
    const x = a * (1 - b / 100);
    const y = x * (1 - (c ?? 0) / 100);
    if (y < 0) return null;
    return { label: P.pay, value: tk(y), lines: [[P.save, tk(a - y)], ...(c ? ([[P.real, `${n((1 - y / (a || 1)) * 100)}%`]] as [string, string][]) : [])], steps: [`${n(a)} × ${n(b)} ÷ ${n(100)} = ${n(a - x)}`, `${n(a)} − ${n(a - x)} = ${n(x)}`, ...(c ? [`${n(x)} − ${n(x)} × ${n(c)} ÷ ${n(100)} = ${n(y)}`] : [])] };
  })();

  return (
    <Frame L={L} ready={ready} result={result} choices={<Pick label={P.mode} value={s.mode} options={MODES.map((m) => [m, P[m]] as const)} onChange={(mode) => set((x) => ({ ...x, mode }))} />}>
      <section className={grid}>
        {s.mode === "of" && <><Num name="a" label={P.ofA} value={s.a} onChange={put("a")} unit="%" /><Num name="b" label={P.ofB} value={s.b} onChange={put("b")} /></>}
        {s.mode === "what" && <><Num name="a" label={P.whatA} value={s.a} onChange={put("a")} /><Num name="b" label={P.whatB} value={s.b} onChange={put("b")} /></>}
        {s.mode === "change" && <><Num name="a" label={P.chA} value={s.a} onChange={put("a")} /><Num name="b" label={P.chB} value={s.b} onChange={put("b")} /></>}
        {s.mode === "off" && <><Num name="a" label={P.offA} value={s.a} onChange={put("a")} unit={L.taka} /><Num name="b" label={P.offB} value={s.b} onChange={put("b")} unit="%" /><Num name="c" label={P.offC} value={s.c} onChange={put("c")} unit="%" /></>}
        {s.mode === "vat" && (
          <>
            <Num name="a" label={P.vatA} value={s.a} onChange={put("a")} unit={L.taka} />
            <Num name="rate" label={P.vatB} value={s.rate} onChange={put("rate")} unit="%" />
            <div className="sm:col-span-2"><Pick label={P.vat} value={s.incl ? "in" : "out"} options={[["out", P.vatOut], ["in", P.vatIn]]} onChange={(k) => set((x) => ({ ...x, incl: k === "in" }))} /></div>
          </>
        )}
      </section>
      {s.mode === "vat" && <p className={note}>{P.vatNote}</p>}
    </Frame>
  );
}

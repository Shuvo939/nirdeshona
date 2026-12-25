import { M } from "@/components/ict/maths-text";

import { FigFrame } from "./frame";

/** AND, OR and NOT as shaded areas of two circles. */
export function BoolVenn() {
  const panel = (ox: number, title: string, expr: string, kind: "and" | "or" | "not") => (
    <g transform={`translate(${ox} 0)`}>
      <defs>
        <clipPath id={`vA${ox}`}>
          <circle cx={78} cy={92} r={52} />
        </clipPath>
      </defs>
      <rect x={6} y={30} width={196} height={124} rx={14} className={kind === "not" ? "fill-foreground/80" : "fill-card stroke-border"} strokeWidth={1} />
      {kind === "or" && (
        <>
          <circle cx={78} cy={92} r={52} className="fill-foreground/80" />
          <circle cx={130} cy={92} r={52} className="fill-foreground/80" />
        </>
      )}
      {kind === "and" && <circle cx={130} cy={92} r={52} clipPath={`url(#vA${ox})`} className="fill-foreground/80" />}
      {kind === "not" && <circle cx={104} cy={92} r={52} className="fill-card" />}
      {kind !== "not" ? (
        <>
          <circle cx={78} cy={92} r={52} fill="none" className="stroke-foreground" strokeWidth={2} />
          <circle cx={130} cy={92} r={52} fill="none" className="stroke-foreground" strokeWidth={2} />
          <text x={52} y={96} className="fill-muted-foreground text-[15px] font-bold">A</text>
          <text x={146} y={96} className="fill-muted-foreground text-[15px] font-bold">B</text>
        </>
      ) : (
        <>
          <circle cx={104} cy={92} r={52} fill="none" className="stroke-foreground" strokeWidth={2} />
          <text x={98} y={98} className="fill-foreground text-[15px] font-bold">A</text>
        </>
      )}
      <text x={104} y={20} textAnchor="middle" className="fill-foreground text-[14px] font-bold">{title}</text>
      <text x={104} y={178} textAnchor="middle" className="fill-foreground font-mono text-[15px] font-bold">{expr}</text>
    </g>
  );
  return (
    <FigFrame caption="ভেন চিত্রে বুলিয়ান অপারেশন — গাঢ় অংশটি ১ (সত্য)">
      <svg viewBox="0 0 640 190" className="h-auto w-full min-w-[600px]" role="img" aria-label="AND, OR, NOT এর ভেন চিত্র">
        {panel(0, "AND", "A · B", "and")}
        {panel(216, "OR", "A + B", "or")}
        {panel(432, "NOT", "A'", "not")}
      </svg>
    </FigFrame>
  );
}

const SYM: Record<string, string> = {
  AND: "M 0 0 L 22 0 A 20 20 0 0 1 22 40 L 0 40 Z",
  OR: "M -4 0 Q 30 0 46 20 Q 30 40 -4 40 Q 10 20 -4 0 Z",
  NOT: "M 0 0 L 36 20 L 0 40 Z",
};

/** All seven gates with symbol, expression and truth table. */
export function GateSymbols() {
  const gates = [
    { n: "AND", s: "AND", e: "A·B", out: [0, 0, 0, 1] },
    { n: "OR", s: "OR", e: "A+B", out: [0, 1, 1, 1] },
    { n: "NOT", s: "NOT", e: "A'", out: [1, 0] },
    { n: "NAND", s: "AND", e: "(A·B)'", out: [1, 1, 1, 0], bubble: true },
    { n: "NOR", s: "OR", e: "(A+B)'", out: [1, 0, 0, 0], bubble: true },
    { n: "XOR", s: "OR", e: "A⊕B", out: [0, 1, 1, 0], xor: true },
    { n: "XNOR", s: "OR", e: "(A⊕B)'", out: [1, 0, 0, 1], xor: true, bubble: true },
  ];
  return (
    <FigFrame caption="সাতটি লজিক গেট — প্রতীক, সমীকরণ ও সত্যক সারণি">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {gates.map((g) => {
          const one = g.out.length === 2;
          const inputs = one ? ["0", "1"] : ["00", "01", "10", "11"];
          return (
            <div key={g.n} className="rounded-2xl border border-border bg-background p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold">{g.n}</span>
                <span className="font-mono text-xs text-muted-foreground"><M>{`Y = ${g.e}`}</M></span>
              </div>
              <svg viewBox="-24 -6 100 52" className="my-1 h-14 w-full" aria-hidden>
                {!one && <line x1={-20} y1={10} x2={2} y2={10} className="stroke-foreground" strokeWidth={2} />}
                {!one && <line x1={-20} y1={30} x2={2} y2={30} className="stroke-foreground" strokeWidth={2} />}
                {one && <line x1={-20} y1={20} x2={0} y2={20} className="stroke-foreground" strokeWidth={2} />}
                {g.xor && <path d="M -10 0 Q 4 20 -10 40" fill="none" className="stroke-foreground" strokeWidth={2} />}
                <path d={SYM[g.s]} className="fill-card stroke-foreground" strokeWidth={2.2} />
                {(g.bubble || g.n === "NOT") && <circle cx={g.s === "NOT" ? 41 : g.s === "AND" ? 47 : 51} cy={20} r={4.5} className="fill-card stroke-foreground" strokeWidth={2} />}
                <line x1={g.s === "NOT" ? 46 : g.bubble ? (g.s === "AND" ? 52 : 56) : g.s === "AND" ? 42 : 46} y1={20} x2={72} y2={20} className="stroke-foreground" strokeWidth={2} />
              </svg>
              <table className="w-full text-center font-mono text-[11px] tabular-nums">
                <tbody>
                  {inputs.map((x, i) => (
                    <tr key={x} className="border-t border-border/60">
                      <td className="py-0.5 text-muted-foreground">{x.split("").join(" ")}</td>
                      <td className={g.out[i] ? "py-0.5 font-bold" : "py-0.5"}>{g.out[i]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
        <div className="grid place-items-center rounded-2xl bg-foreground p-3 text-center text-sm text-background">
          <p>
            <b>NAND</b> ও <b>NOR</b> সর্বজনীন — এদের যেকোনো একটি দিয়েই সব গেট বানানো যায়।
          </p>
        </div>
      </div>
    </FigFrame>
  );
}

/** Column addition in binary with the carries shown above. */
export function BinaryAdd({ a = "1011", b = "0110" }: { a?: string; b?: string }) {
  const n = Math.max(a.length, b.length);
  const A = a.padStart(n, "0");
  const B = b.padStart(n, "0");
  const sum: string[] = [];
  const carry: string[] = Array(n + 1).fill("");
  let c = 0;
  for (let i = n - 1; i >= 0; i--) {
    const s = Number(A[i]) + Number(B[i]) + c;
    sum.unshift(String(s % 2));
    c = s > 1 ? 1 : 0;
    carry[i] = c ? "1" : "";
  }
  if (c) sum.unshift("1");
  const cols = sum.length;
  const W = 60 + cols * 44;
  const x = (i: number) => 40 + (cols - n + i) * 44;
  return (
    <FigFrame caption={`${a} + ${b} = ${sum.join("")} (দশমিকে ${parseInt(a, 2)} + ${parseInt(b, 2)} = ${parseInt(sum.join(""), 2)})`} legend={[["bg-accent", "হাতে থাকা (ক্যারি)"]]}>
      <svg viewBox={`0 0 ${W} 200`} className="mx-auto h-auto w-full" style={{ maxWidth: W * 1.4 }} role="img" aria-label="বাইনারি যোগ">
        {carry.slice(0, n).map((cv, i) => cv && <text key={i} x={x(i) - 44 + 14} y={28} textAnchor="middle" className="fill-accent text-[15px] font-bold">1</text>)}
        {A.split("").map((d, i) => (
          <text key={`a${i}`} x={x(i) + 14} y={68} textAnchor="middle" className="fill-foreground font-mono text-[26px] font-bold">{d}</text>
        ))}
        <text x={x(0) - 30} y={108} textAnchor="middle" className="fill-foreground text-[26px] font-bold">+</text>
        {B.split("").map((d, i) => (
          <text key={`b${i}`} x={x(i) + 14} y={108} textAnchor="middle" className="fill-foreground font-mono text-[26px] font-bold">{d}</text>
        ))}
        <line x1={x(0) - 50} y1={124} x2={W - 10} y2={124} className="stroke-foreground" strokeWidth={2.5} />
        {sum.map((d, i) => (
          <g key={`s${i}`}>
            <rect x={40 + i * 44} y={136} width={30} height={40} rx={8} className="fill-foreground" />
            <text x={40 + i * 44 + 15} y={164} textAnchor="middle" className="fill-background font-mono text-[22px] font-bold">{d}</text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** Repeated division: the remainders read bottom to top give the digits. */
export function DivisionLadder({ n = 25, base = 2 }: { n?: number; base?: number }) {
  const rows: { q: number; r: number; v: number }[] = [];
  let v = n;
  while (v > 0) {
    rows.push({ v, q: Math.floor(v / base), r: v % base });
    v = Math.floor(v / base);
  }
  const D = "0123456789ABCDEF";
  const res = rows.map((r) => D[r.r]).reverse().join("");
  return (
    <FigFrame caption={`(${n})₁₀ = (${res})${base === 2 ? "₂" : base === 8 ? "₈" : "₁₆"} — ভাগশেষ নিচ থেকে ওপরে পড়ো`}>
      <svg viewBox={`0 0 420 ${40 + rows.length * 40}`} className="mx-auto h-auto w-full max-w-md" role="img" aria-label="ভাগ করে রূপান্তর">
        {rows.map((r, i) => (
          <g key={i}>
            <text x={60} y={36 + i * 40} textAnchor="end" className="fill-muted-foreground font-mono text-[18px] font-bold">{base}</text>
            <path d={`M 70 ${14 + i * 40} L 70 ${44 + i * 40} L 190 ${44 + i * 40}`} fill="none" className="stroke-foreground" strokeWidth={2} />
            <text x={84} y={36 + i * 40} className="fill-foreground font-mono text-[18px] font-bold">{r.v}</text>
            <text x={210} y={36 + i * 40} className="fill-muted-foreground text-[12px]">ভাগশেষ</text>
            <rect x={268} y={14 + i * 40} width={34} height={30} rx={8} className="fill-foreground" />
            <text x={285} y={35 + i * 40} textAnchor="middle" className="fill-background font-mono text-[16px] font-bold">{D[r.r]}</text>
          </g>
        ))}
        <text x={84} y={36 + rows.length * 40} className="fill-foreground font-mono text-[18px] font-bold">0</text>
        <path d={`M 330 ${30 + (rows.length - 1) * 40} L 330 24`} className="stroke-accent" strokeWidth={3} markerEnd="url(#up)" />
        <defs>
          <marker id="up" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" className="fill-accent" />
          </marker>
        </defs>
        <text x={344} y={34} className="fill-accent text-[12px] font-bold">এভাবে পড়ো</text>
      </svg>
    </FigFrame>
  );
}

/** A letter's code: 'A' → 65 → 01000001, and a Bangla letter's Unicode point. */
export function AsciiBits() {
  const rows = [
    { ch: "A", code: 65, note: "ASCII" },
    { ch: "a", code: 97, note: "ASCII (ছোট হাতের = বড় + 32)" },
    { ch: "0", code: 48, note: "ASCII (অঙ্কও একটি অক্ষর)" },
  ];
  return (
    <FigFrame caption="কিবোর্ডের অক্ষর কম্পিউটারে যেভাবে থাকে">
      <div className="flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.ch} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-background p-3">
            <span className="grid size-12 place-items-center rounded-xl bg-foreground font-mono text-2xl font-bold text-background">{r.ch}</span>
            <span className="text-muted-foreground">→</span>
            <span className="font-mono text-lg font-bold tabular-nums">{r.code}</span>
            <span className="text-muted-foreground">→</span>
            <span className="flex gap-0.5">
              {r.code
                .toString(2)
                .padStart(8, "0")
                .split("")
                .map((b, i) => (
                  <span key={i} className={`grid h-8 w-6 place-items-center rounded-md font-mono text-sm font-bold ${b === "1" ? "bg-foreground text-background" : "bg-muted"}`}>{b}</span>
                ))}
            </span>
            <span className="text-xs text-muted-foreground">{r.note}</span>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-foreground/30 bg-background p-3">
          <span className="grid size-12 place-items-center rounded-xl bg-accent text-2xl font-bold text-on-accent">ক</span>
          <span className="text-muted-foreground">→</span>
          <span className="font-mono text-lg font-bold">U+0995</span>
          <span className="text-xs text-muted-foreground">Unicode — বাংলা অক্ষরের জায়গা U+0980 থেকে U+09FF</span>
        </div>
      </div>
    </FigFrame>
  );
}

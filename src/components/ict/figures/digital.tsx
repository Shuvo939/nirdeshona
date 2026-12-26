import { FigFrame } from "./frame";

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).replace(/\d/g, (d) => SUP[Number(d)]).replace("-", "⁻");
const DIGIT = "0123456789ABCDEF";

/** Each digit's place value: digit × base^position, then the sum. */
export function PositionalValue({ digits = "1101", base = 2 }: { digits?: string; base?: number }) {
  const [int, frac = ""] = digits.toUpperCase().split(".");
  const cells = [...int.split("").map((d, i) => ({ d, p: int.length - 1 - i })), ...frac.split("").map((d, i) => ({ d, p: -(i + 1) }))];
  const value = cells.reduce((s, c) => s + DIGIT.indexOf(c.d) * base ** c.p, 0);
  // Up to six digits fit a phone without scrolling; longer numbers shrink a little.
  const w = Math.max(52, Math.min(74, Math.floor(324 / cells.length)));
  const m = Math.max(8, (300 - cells.length * w + 8) / 2);
  const W = cells.length * w - 8 + 2 * m;
  return (
    <FigFrame caption={`স্থানীয় মান: (${digits})${base === 10 ? "₁₀" : base === 2 ? "₂" : base === 8 ? "₈" : "₁₆"} = ${value}`}>
      <div className="nd-scroll-thin overflow-x-auto">
        <svg viewBox={`0 0 ${W} 210`} className="mx-auto h-auto w-full" style={{ maxWidth: W, minWidth: Math.round(W * 0.8) }} role="img" aria-label="স্থানীয় মান">
          {cells.map((c, i) => {
            const x = m + i * w;
            return (
              <g key={i}>
                <text x={x + w / 2 - 4} y={22} textAnchor="middle" className="fill-muted-foreground text-[12px] font-semibold">অবস্থান {c.p}</text>
                <rect x={x} y={32} width={w - 8} height={56} rx={12} className="fill-foreground" />
                <text x={x + w / 2 - 4} y={70} textAnchor="middle" className="fill-background text-[26px] font-bold">{c.d}</text>
                <text x={x + w / 2 - 4} y={112} textAnchor="middle" className="fill-foreground text-[14px] font-semibold">× {base}{sup(c.p)}</text>
                <rect x={x + 2} y={124} width={w - 12} height={34} rx={8} className="fill-muted" />
                <text x={x + w / 2 - 4} y={146} textAnchor="middle" className="fill-foreground text-[12.5px] font-bold">{+(DIGIT.indexOf(c.d) * base ** c.p).toFixed(4)}</text>
                {i < cells.length - 1 && <text x={x + w - 4} y={146} textAnchor="middle" className="fill-muted-foreground text-[15px] font-bold">+</text>}
              </g>
            );
          })}
          {frac && <circle cx={m + int.length * w - 4} cy={84} r={4} className="fill-accent" />}
          <text x={W / 2} y={192} textAnchor="middle" className="fill-foreground text-[15px] font-bold">যোগফল = {+value.toFixed(6)}</text>
        </svg>
      </div>
    </FigFrame>
  );
}

/** Bit → byte → KB → MB → GB → TB, each 1024 times the one before. */
export function MemoryUnits() {
  const u = [
    ["বিট", "0 বা 1"],
    ["নিবল", "4 বিট"],
    ["বাইট", "8 বিট"],
    ["KB", "1024 বাইট"],
    ["MB", "1024 KB"],
    ["GB", "1024 MB"],
    ["TB", "1024 GB"],
    ["PB", "1024 TB"],
  ];
  return (
    <FigFrame caption="মেমোরির একক — প্রতিটি আগেরটির ১০২৪ গুণ (বাইট থেকে)">
      <ul className="mx-auto grid max-w-lg gap-1.5" aria-label="মেমোরির একক">
        {u.map(([n, d], i) => (
          <li key={n} className="flex items-center gap-3 rounded-xl px-3 py-2 text-background" style={{ width: `${44 + (i * 56) / (u.length - 1)}%`, background: `color-mix(in srgb, var(--foreground) ${62 + (i * 38) / (u.length - 1)}%, var(--card))` }}>
            <b className="text-[15px]">{n}</b>
            <span className="ml-auto whitespace-nowrap text-[13px]">{d}</span>
          </li>
        ))}
      </ul>
    </FigFrame>
  );
}

/** The half adder: A, B → XOR gives the sum, AND gives the carry; with its truth table. */
export function HalfAdder() {
  return (
    <FigFrame caption="হাফ অ্যাডার: S = A ⊕ B, C = A · B">
      <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <svg viewBox="0 0 420 220" className="h-auto w-full" role="img" aria-label="হাফ অ্যাডার সার্কিট">
          <text x={10} y={54} className="fill-foreground text-[16px] font-bold">A</text>
          <text x={10} y={124} className="fill-foreground text-[16px] font-bold">B</text>
          <line x1={28} y1={50} x2={190} y2={50} className="stroke-foreground" strokeWidth={2} />
          <line x1={28} y1={120} x2={190} y2={120} className="stroke-foreground" strokeWidth={2} />
          <circle cx={90} cy={50} r={4} className="fill-foreground" />
          <circle cx={120} cy={120} r={4} className="fill-foreground" />
          <path d="M 90 50 L 90 150 L 190 150" fill="none" className="stroke-foreground" strokeWidth={2} />
          <path d="M 120 120 L 120 190 L 190 190" fill="none" className="stroke-foreground" strokeWidth={2} />
          {/* XOR */}
          <path d="M 196 36 Q 230 36 262 85 Q 230 134 196 134 Q 216 85 196 36 Z" className="fill-card stroke-foreground" strokeWidth={2.5} />
          <path d="M 186 36 Q 206 85 186 134" fill="none" className="stroke-foreground" strokeWidth={2.5} />
          <text x={222} y={90} textAnchor="middle" className="fill-foreground text-[12px] font-bold">XOR</text>
          <line x1={262} y1={85} x2={360} y2={85} className="stroke-foreground" strokeWidth={2} />
          <text x={368} y={90} className="fill-foreground text-[16px] font-bold">S</text>
          {/* AND */}
          <path d="M 196 140 L 230 140 A 30 30 0 0 1 230 200 L 196 200 Z" className="fill-card stroke-foreground" strokeWidth={2.5} />
          <text x={222} y={175} textAnchor="middle" className="fill-foreground text-[12px] font-bold">AND</text>
          <line x1={260} y1={170} x2={360} y2={170} className="stroke-foreground" strokeWidth={2} />
          <text x={368} y={175} className="fill-foreground text-[16px] font-bold">C</text>
        </svg>
        <table className="w-full text-center text-sm tabular-nums">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="py-1.5">A</th>
              <th>B</th>
              <th>S</th>
              <th>C</th>
            </tr>
          </thead>
          <tbody>
            {[
              [0, 0, 0, 0],
              [0, 1, 1, 0],
              [1, 0, 1, 0],
              [1, 1, 0, 1],
            ].map((r) => (
              <tr key={r.join("")} className="border-b border-border/60 last:border-0">
                {r.map((v, i) => (
                  <td key={i} className={i >= 2 ? "py-1.5 font-bold" : "py-1.5"}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </FigFrame>
  );
}

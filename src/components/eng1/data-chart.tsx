import { FigFrame } from "@/components/ict/figures/frame";
import { formatNumber } from "@/lib/i18n/config";
import { top, type Chart } from "@/lib/eng1/chart";

/*
 * The charts of question 10, drawn from their numbers (lib/eng1/chart.ts): bars, lines, a pie, or a table. In English and with every
 * value printed, as on the board's paper; colours are only a help, each part carries its name. The numbers stand below as a table too.
 */
const W = 350;
const C = (i: number) => `var(--viz-${i + 1})`;
const wrap = (s: string, most: number) => s.split(" ").reduce<string[]>((a, w) => (a.length && `${a.at(-1)} ${w}`.length <= most ? [...a.slice(0, -1), `${a.at(-1)} ${w}`] : [...a, w]), []);

/** A long unit ("thousand") is said once over the chart; only "%" and the like stand at every number. */
const short = (unit: string) => (unit.trim().length > 2 ? "" : unit);

export function DataChart({ caption, ...c }: Chart & { caption?: string }) {
  const name = `${c.title}. ${c.series.map((s) => `${s.name}: ${c.x.map((x, i) => `${x} ${s.values[i]}${c.unit}`).join(", ")}`).join(". ")}`;
  return (
    <FigFrame caption={caption}>
      <figure className="mx-auto max-w-xl" lang="en">
        <figcaption className="mb-2 text-center text-[15px] font-bold">
          {c.title}
          {c.kind !== "table" && c.unit && !short(c.unit) && <span className="block text-xs font-medium text-muted-foreground">(in {c.unit.trim()})</span>}
        </figcaption>
        {c.kind === "table" ? <Numbers c={c} /> : c.kind === "pie" ? <Pie c={c} name={name} /> : <Axes c={c} name={name} />}
        {c.kind !== "table" && c.series.length > 1 && (
          <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
            {c.series.map((s, i) => <li key={s.name} className="flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: C(i) }} />{s.name}</li>)}
          </ul>
        )}
        {c.kind !== "table" && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-center font-semibold text-muted-foreground" lang="bn">সংখ্যাগুলো ছকে দেখো</summary>
            <div className="mt-2"><Numbers c={c} /></div>
          </details>
        )}
      </figure>
    </FigFrame>
  );
}

function Numbers({ c }: { c: Chart }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted">
          <tr><th className="px-3 py-2 text-left font-semibold">{c.label ?? ""}</th>{c.series.map((s) => <th key={s.name} className="px-3 py-2 text-right font-semibold">{s.name}{c.unit && ` (${c.unit.trim()})`}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {c.x.map((x, i) => <tr key={x}><th scope="row" className="px-3 py-2 text-left font-medium">{x}</th>{c.series.map((s) => <td key={s.name} className="px-3 py-2 text-right tabular-nums">{s.values[i]}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

function Axes({ c, name }: { c: Chart; name: string }) {
  const H = 220;
  const L = 34;
  const max = top(c);
  const y = (v: number) => 16 + (1 - v / max) * (H - 16);
  const step = (W - L - 8) / c.x.length;
  const mid = (i: number) => L + step * (i + 0.5);
  const bar = Math.min(38, (step - 10) / c.series.length);
  const rows = c.x.map((x) => wrap(x, Math.max(6, Math.floor(step / 6.5))));
  const deep = Math.max(...rows.map((r) => r.length));
  return (
    <svg viewBox={`0 0 ${W} ${H + 12 + deep * 14}`} className="w-full" role="img" aria-label={name}>
      {[0, 1, 2, 3, 4].map((k) => {
        const v = (max / 4) * k;
        return (
          <g key={k}>
            <line x1={L} x2={W - 4} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">{formatNumber(v, "en")}{short(c.unit)}</text>
          </g>
        );
      })}
      {c.kind === "bar" &&
        c.series.map((s, k) =>
          s.values.map((v, i) => {
            const x = mid(i) - (bar * c.series.length) / 2 + k * bar + 1;
            const h = H - y(v);
            const r = Math.min(4, h);
            return (
              <g key={`${k}-${i}`}>
                <path d={`M${x} ${H}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bar - 2 - r * 2}q${r} 0 ${r} ${r}v${h - r}z`} style={{ fill: C(k) }}><title>{`${c.x[i]}, ${s.name}: ${v}${c.unit}`}</title></path>
                <text x={x + bar / 2 - 1} y={y(v) - 5} textAnchor="middle" className="fill-foreground text-[11px] font-semibold">{v}{short(c.unit)}</text>
              </g>
            );
          }),
        )}
      {c.kind === "line" &&
        c.series.map((s, k) => (
          <g key={s.name}>
            <polyline points={s.values.map((v, i) => `${mid(i)},${y(v)}`).join(" ")} fill="none" strokeWidth={2} strokeLinejoin="round" style={{ stroke: C(k) }} />
            {s.values.map((v, i) => {
              // Where two lines run together the lower one is named below its mark.
              const below = c.series.some((o, j) => j !== k && (o.values[i] > v || (o.values[i] === v && j < k)));
              return (
                <g key={i}>
                  <circle cx={mid(i)} cy={y(v)} r={4.5} strokeWidth={2} className="stroke-card" style={{ fill: C(k) }}><title>{`${c.x[i]}, ${s.name}: ${v}${c.unit}`}</title></circle>
                  <text x={mid(i)} y={y(v) + (below ? 18 : -10)} textAnchor="middle" className="fill-foreground text-[11px] font-semibold">{v}{short(c.unit)}</text>
                </g>
              );
            })}
          </g>
        ))}
      {rows.map((r, i) => r.map((t, j) => <text key={`${i}-${j}`} x={mid(i)} y={H + 18 + j * 14} textAnchor="middle" className="fill-foreground text-[12px]">{t}</text>))}
    </svg>
  );
}

function Pie({ c, name }: { c: Chart; name: string }) {
  const values = c.series[0].values;
  const all = values.reduce((a, b) => a + b, 0);
  const R = 74;
  const [cx, cy] = [W / 2, 122];
  const at = (share: number, r: number) => [cx + Math.sin(share * 2 * Math.PI) * r, cy - Math.cos(share * 2 * Math.PI) * r];
  const from = values.map((_, i) => values.slice(0, i).reduce((a, b) => a + b, 0) / all);
  return (
    <svg viewBox={`0 0 ${W} 248`} className="w-full" role="img" aria-label={name}>
      {values.map((v, i) => {
        const [a, b] = [from[i], from[i] + v / all];
        const [x1, y1] = at(a, R);
        const [x2, y2] = at(b, R);
        const m = (a + b) / 2;
        const [lx, ly] = at(m, R + 10);
        const left = m > 0.5;
        const lines = wrap(c.x[i], 13);
        // The name and its number stand as one block outside the circle, above it at the top and below it at the bottom.
        const deep = (lines.length + 1) * 14;
        return (
          <g key={c.x[i]}>
            <path d={`M${cx} ${cy}L${x1} ${y1}A${R} ${R} 0 ${b - a > 0.5 ? 1 : 0} 1 ${x2} ${y2}z`} strokeWidth={2} className="stroke-card" style={{ fill: C(i) }}><title>{`${c.x[i]}: ${v}${c.unit}`}</title></path>
            <text x={lx} y={ly - (Math.cos(m * 2 * Math.PI) * deep) / 2 - deep / 2 + 11} textAnchor={left ? "end" : "start"} className="fill-foreground text-[12px]">
              {lines.map((t, j) => <tspan key={j} x={lx} dy={j ? 14 : 0}>{t}</tspan>)}
              <tspan x={lx} dy={14} className="font-bold">{v}{short(c.unit)}</tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
}

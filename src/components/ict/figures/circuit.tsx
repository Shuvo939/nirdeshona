"use client";

import { useMemo, useState } from "react";

import { GateShape } from "@/components/ict/labs/gate-shape";
import { M } from "@/components/course-kit/maths-text";
import { CIRCUIT_DEFS, placeCircuit, type Placed } from "@/lib/ict/circuits";
import { evaluate, truthTable } from "@/lib/ict/logic";
import { cn } from "@/lib/utils";

import { BarText } from "./bar-text";
import { FigFrame } from "./frame";

const ROW = 66;
const TOP = 26;
const GW = 54;
const GH = 38;
/** Three gates deep, the gaps close up so the output still fits a phone. */
const gapFor = (cols: number) => (cols > 3 ? 36 : 50);
const LEFT = 4;
const IN_W = 30;

type P = { x: number; y: number };

/** Where things go: inputs in the first column, then a column of gates per level, then the outputs. */
function geometry(p: Placed) {
  const gap = gapFor(p.cols);
  const colX = (c: number) => (c === 0 ? LEFT : LEFT + IN_W + gap + (c - 1) * (GW + gap));
  const cy = (id: string) => TOP + p.row[id] * ROW + GH / 2;
  const width = colX(p.cols) + 34;
  const height = TOP + Math.max(...Object.values(p.row)) * ROW + GH + 12;
  const out = (id: string): P => ({ x: p.col[id] === 0 ? LEFT + IN_W : colX(p.col[id]) + GW, y: cy(id) });
  const pin = (id: string, k: number, pins: number): P => ({ x: colX(p.col[id]), y: pins === 1 ? cy(id) : cy(id) + (k === 0 ? -GH * 0.24 : GH * 0.24) });
  /** Would a level line at y run through a gate or its label in this column? */
  const hits = (c: number, y: number) => Object.keys(p.row).some((id) => p.col[id] === c && y > cy(id) - GH / 2 - 21 && y < cy(id) + GH / 2 + 5);

  const tracks = new Map<string, number>();
  const used = new Map<number, number>();
  /** Each source gets its own upright line in the gap before a column, so two signals never share one. */
  const track = (c: number, src: string) => {
    const key = `${c}:${src}`;
    if (!tracks.has(key)) {
      const n = used.get(c) ?? 0;
      used.set(c, n + 1);
      tracks.set(key, colX(c) - 12 - n * 8);
    }
    return tracks.get(key)!;
  };
  const wires = p.circuit.wires.map((w) => {
    const node = p.circuit.nodes.find((n) => n.id === w.to)!;
    const a = out(w.from);
    const b = pin(w.to, w.pin, node.type === "gate" && node.gate !== "NOT" ? 2 : 1);
    const first = p.col[w.from] + 1;
    const last = p.col[w.to];
    if (Math.abs(a.y - b.y) < 0.5 && first === last) return { w, pts: [a, b] };
    if (first === last) {
      const t = track(last, w.from);
      return { w, pts: [a, { x: t, y: a.y }, { x: t, y: b.y }, b] };
    }
    const free = (y: number) => {
      for (let c = first; c < last; c++) if (hits(c, y)) return false;
      return true;
    };
    const lane = [a.y, b.y, ...Array.from({ length: 24 }, (_, k) => (a.y + b.y) / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 7)].find((y) => y > 6 && y < height - 4 && free(y)) ?? height - 6;
    const pts: P[] = [a];
    if (lane !== a.y) {
      const t = track(first, w.from);
      pts.push({ x: t, y: a.y }, { x: t, y: lane });
    }
    if (lane !== b.y) {
      const t = track(last, w.from);
      pts.push({ x: t, y: lane }, { x: t, y: b.y });
    }
    pts.push(b);
    return { w, pts };
  });
  // A dot where one signal splits: a corner of one branch lying inside another branch of the same signal.
  const dots: (P & { from: string })[] = [];
  const inside = (q: P, u: P, v: P) => (u.x === v.x && q.x === u.x && q.y > Math.min(u.y, v.y) + 1 && q.y < Math.max(u.y, v.y) - 1) || (u.y === v.y && q.y === u.y && q.x > Math.min(u.x, v.x) + 1 && q.x < Math.max(u.x, v.x) - 1);
  for (const one of wires)
    for (const two of wires) {
      if (one === two || one.w.from !== two.w.from) continue;
      for (const q of one.pts.slice(1, -1))
        for (let k = 1; k < two.pts.length; k++) if (inside(q, two.pts[k - 1], two.pts[k]) && !dots.some((d) => d.from === one.w.from && d.x === q.x && d.y === q.y)) dots.push({ ...q, from: one.w.from });
    }
  // Two branches leaving the same corner in opposite directions also meet there.
  for (const one of wires)
    for (const two of wires) {
      if (one === two || one.w.from !== two.w.from || one.pts.length < 4 || two.pts.length < 4) continue;
      const [p1, p2] = [one.pts[1], one.pts[2]];
      const [q1, q2] = [two.pts[1], two.pts[2]];
      if (p1.x === q1.x && p1.y === q1.y && (p2.y - p1.y) * (q2.y - q1.y) < 0 && !dots.some((d) => d.from === one.w.from && d.x === p1.x && d.y === p1.y)) dots.push({ ...p1, from: one.w.from });
    }
  return { colX, cy, width, height, out, wires, dots };
}

/** A lesson's circuit, alive: tap an input, and the wires carrying 1 light up through the gates. */
export function LogicCircuit({ preset, table = false, on = [] }: { preset: string; table?: boolean; on?: string[] }) {
  const def = CIRCUIT_DEFS[preset] ?? CIRCUIT_DEFS["gate-and"];
  const p = useMemo(() => placeCircuit(def), [def]);
  const g = useMemo(() => geometry(p), [p]);
  const names = Object.keys(def.in);
  const show = (x: string) => def.names?.[x] ?? x;
  const showExpr = (e: string) => e.replace(/[A-Z]/g, show);
  const [vals, setVals] = useState<Record<string, boolean>>(() => Object.fromEntries(names.map((n) => [n, on.includes(n)])));
  const v = evaluate(p.circuit, vals);
  const rows = useMemo(() => truthTable(p.circuit), [p]);
  const live = names.reduce((m, n) => m * 2 + Number(vals[n]), 0);
  const flip = (n: string) => setVals((x) => ({ ...x, [n]: !x[n] }));
  return (
    <FigFrame caption={`${def.title} — ইনপুটে ট্যাপ করো, যে তারে 1 যাচ্ছে সেটি সবুজ হবে`}>
      <svg viewBox={`0 0 ${g.width} ${g.height}`} className="mx-auto h-auto w-full select-none" style={{ maxWidth: g.width * 1.35, minWidth: g.width * 0.81 }} role="group" aria-label={def.title}>
        {[...g.wires].sort((a, b) => Number(v[a.w.from]) - Number(v[b.w.from])).map(({ w, pts }) => (
          <polyline key={`${w.from}-${w.to}-${w.pin}`} points={pts.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" strokeLinejoin="round" strokeWidth={2.4} className={cn("transition-colors", v[w.from] ? "stroke-success" : "stroke-muted-foreground/55")} />
        ))}
        {g.dots.map((d) => (
          <circle key={`${d.from}${d.x},${d.y}`} cx={d.x} cy={d.y} r={3.6} className={v[d.from] ? "fill-success" : "fill-muted-foreground"} />
        ))}
        {Object.entries(def.gates).map(([id, q]) => (
          <g key={id}>
            <GateShape kind={q.g} x={g.colX(p.col[id])} y={g.cy(id) - GH / 2} w={GW} h={GH} on={v[id]} font={12.5} />
            {q.e && (
              <text x={g.colX(p.col[id]) + GW / 2} y={g.cy(id) - GH / 2 - 7} textAnchor="middle" className="fill-primary font-mono text-[12.6px] font-bold">
                <BarText>{showExpr(q.e)}</BarText>
              </text>
            )}
          </g>
        ))}
        {names.map((n) => (
          <g
            key={n}
            role="button"
            tabIndex={0}
            aria-pressed={vals[n]}
            aria-label={`ইনপুট ${show(n)} = ${vals[n] ? 1 : 0}`}
            className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-primary"
            onClick={() => flip(n)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              flip(n);
            }}
          >
            <rect x={0} y={g.cy(n) - 27} width={46} height={50} fill="transparent" />
            <rect x={LEFT} y={g.cy(n) - 15} width={IN_W} height={30} rx={8} strokeWidth={2} className={cn("transition-colors", vals[n] ? "fill-success stroke-success" : "fill-card stroke-foreground")} />
            <text x={LEFT + IN_W / 2} y={g.cy(n) + 5} textAnchor="middle" className={cn("font-mono text-[15px] font-bold", vals[n] ? "fill-white" : "fill-foreground")}>
              {vals[n] ? 1 : 0}
            </text>
            <text x={LEFT + IN_W / 2} y={g.cy(n) - 19} textAnchor="middle" className="fill-foreground font-mono text-[12.6px] font-bold">
              {show(n)}
            </text>
          </g>
        ))}
        {Object.keys(def.out).map((o) => {
          const id = `out:${o}`;
          const x = g.colX(p.cols) + 15;
          return (
            <g key={o}>
              <circle cx={x} cy={g.cy(id)} r={15} strokeWidth={2} className={cn("transition-colors", v[id] ? "fill-warning stroke-warning" : "fill-card stroke-border")} />
              <text x={x} y={g.cy(id) + 5} textAnchor="middle" className="fill-foreground font-mono text-[15px] font-bold">
                {v[id] ? 1 : 0}
              </text>
              <text x={x} y={g.cy(id) - 19} textAnchor="middle" className="fill-foreground font-mono text-[12.6px] font-bold">
                {show(o)}
              </text>
            </g>
          );
        })}
      </svg>
      {table && (
        <table className="mx-auto mt-3 w-full max-w-sm border-separate border-spacing-0 overflow-hidden rounded-2xl border border-border bg-card text-center font-mono text-sm">
          <thead>
            <tr className="bg-muted">
              {[...rows.inputs, ...rows.outputs].map((h, i) => (
                <th key={h} className={cn("py-1.5 font-bold", i === rows.inputs.length && "border-l border-border")}>
                  <M>{show(h)}</M>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.rows.map((r, i) => (
              <tr key={i} className={i === live ? "bg-warning-soft" : undefined}>
                {[...r.inputs, ...r.outputs].map((b, j) => (
                  <td key={j} className={cn("border-t border-border/60 py-1", j === r.inputs.length && "border-l border-l-border", b && "font-bold")}>
                    {Number(b)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </FigFrame>
  );
}

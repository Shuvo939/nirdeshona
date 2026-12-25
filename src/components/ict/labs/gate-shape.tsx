import type { GateKind } from "@/lib/ict/logic";

/** The textbook (ANSI) symbol of a gate, drawn in a w×h box. */
export function GateShape({ kind, x, y, w, h, on, selected, font = 11 }: { kind: GateKind; x: number; y: number; w: number; h: number; on?: boolean; selected?: boolean; font?: number }) {
  const stroke = selected ? "stroke-primary" : "stroke-foreground";
  const fill = on ? "fill-success/15" : "fill-card";
  const bubble = kind === "NAND" || kind === "NOR" || kind === "NOT" || kind === "XNOR";
  const bw = bubble ? w - 10 : w;
  const cy = y + h / 2;
  let d: string;
  if (kind === "AND" || kind === "NAND") d = `M${x},${y} H${x + bw / 2} A${bw / 2},${h / 2} 0 0 1 ${x + bw / 2},${y + h} H${x} Z`;
  else if (kind === "NOT") d = `M${x},${y} L${x + bw},${cy} L${x},${y + h} Z`;
  else d = `M${x},${y} Q${x + bw * 0.55},${y} ${x + bw},${cy} Q${x + bw * 0.55},${y + h} ${x},${y + h} Q${x + bw * 0.28},${cy} ${x},${y} Z`;
  return (
    <g>
      {(kind === "XOR" || kind === "XNOR") && <path d={`M${x - 8},${y} Q${x + bw * 0.28 - 8},${cy} ${x - 8},${y + h}`} className={stroke} fill="none" strokeWidth={2.5} />}
      <path d={d} className={`${stroke} ${fill}`} strokeWidth={2.5} />
      {bubble && <circle cx={x + bw + 5} cy={cy} r={5} className={`${stroke} fill-card`} strokeWidth={2.5} />}
      <text x={x + bw * (kind.endsWith("OR") ? 0.47 : 0.42)} y={cy + 4} textAnchor="middle" style={{ fontSize: font }} className="fill-foreground font-mono font-bold">
        {kind}
      </text>
    </g>
  );
}

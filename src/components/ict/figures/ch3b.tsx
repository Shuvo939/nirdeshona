"use client";

import { useState, type ReactNode } from "react";

import { M } from "@/components/course-kit/maths-text";
import { gate, type GateKind } from "@/lib/ict/logic";
import { cn } from "@/lib/utils";

import { BarText } from "./bar-text";
import { FigFrame } from "./frame";

/* Chapter 3 figures, part B: Boolean algebra, gates and digital devices. Most can be tried by hand. */
const svg = "mx-auto h-auto w-full max-w-lg select-none";
const box = "fill-card stroke-border";
const t13 = "fill-foreground text-[13px] font-bold";
const t12 = "fill-muted-foreground text-[12px]";
const wire = (on: boolean) => cn("transition-colors", on ? "stroke-success" : "stroke-muted-foreground/60");
const btn = "inline-flex h-11 items-center justify-center rounded-2xl px-4 text-sm font-bold transition active:scale-95";
const primary = cn(btn, "bg-foreground text-background disabled:opacity-40");
const soft = cn(btn, "bg-muted hover:bg-muted/70");

function Controls({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-wrap items-center justify-center gap-2">{children}</div>;
}
/** A 0/1 key under a figure. */
function BitKey({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn(btn, "min-w-20 gap-1.5 font-mono", on ? "bg-success text-background" : "bg-muted hover:bg-muted/70")}>
      {label} = {on ? 1 : 0}
    </button>
  );
}

/** Voltage bands: 0–0.8 V is logic 0, 2–5 V is logic 1, between them is not defined. */
export function VoltLevels() {
  const y = (v: number) => 210 - v * 36;
  return (
    <FigFrame caption="ভোল্টেজের কোন সীমা 1 আর কোনটি 0 — মাঝের অংশ ব্যবহার করা হয় না, তাই সামান্য ওঠানামায় ভুল হয় না">
      <svg viewBox="0 0 360 236" className={svg} role="img" aria-label="০ থেকে ০.৮ ভোল্ট লজিক 0, ২ থেকে ৫ ভোল্ট লজিক 1">
        <rect x={60} y={y(5)} width={284} height={y(2) - y(5)} className="fill-success/20" />
        <rect x={60} y={y(2)} width={284} height={y(0.8) - y(2)} className="fill-muted" />
        <rect x={60} y={y(0.8)} width={284} height={y(0) - y(0.8)} className="fill-verified/20" />
        {[0, 0.8, 2, 5].map((v) => (
          <g key={v}>
            <line x1={54} x2={344} y1={y(v)} y2={y(v)} className="stroke-foreground/30" strokeDasharray="4 4" />
            <text x={48} y={y(v) + 5} textAnchor="end" className={t13}>
              {v} V
            </text>
          </g>
        ))}
        <polyline points={`64,${y(0.2)} 110,${y(0.2)} 114,${y(4.4)} 170,${y(4.4)} 174,${y(0.3)} 226,${y(0.3)} 230,${y(4.6)} 286,${y(4.6)} 290,${y(0.2)} 340,${y(0.2)}`} fill="none" className="stroke-foreground" strokeWidth={3} strokeLinejoin="round" />
        {[
          [87, "0"],
          [142, "1"],
          [200, "0"],
          [258, "1"],
          [315, "0"],
        ].map(([x, b], i) => (
          <text key={i} x={Number(x)} y={b === "1" ? y(3.3) : y(1.15)} textAnchor="middle" className="fill-foreground font-mono text-[17px] font-bold">
            {b}
          </text>
        ))}
        <text x={338} y={y(4.55)} textAnchor="end" className="fill-success text-[12px] font-bold">
          লজিক 1
        </text>
        <text y={y(1.5)} textAnchor="middle" className={t12}>
          <tspan x={258}>সংজ্ঞায়িত</tspan>
          <tspan x={258} dy={16}>নয়</tspan>
        </text>
      </svg>
    </FigFrame>
  );
}

/** A bulb worked by switches: parallel = OR, series = AND, a switch across the bulb = NOT. */
export function SwitchGate({ kind = "OR" }: { kind?: "OR" | "AND" | "NOT" }) {
  const [a, setA] = useState(false);
  const [b, setB] = useState(false);
  const y = gate(kind, kind === "NOT" ? [a] : [a, b]);
  const sw = (x: number, cy: number, on: boolean, label: string, flip: () => void) => (
    <g role="button" tabIndex={0} aria-pressed={on} aria-label={`সুইচ ${label}`} className="cursor-pointer outline-none" onClick={flip} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), flip())}>
      <rect x={x - 12} y={cy - 32} width={74} height={48} fill="transparent" />
      <circle cx={x} cy={cy} r={4.5} className="fill-foreground" />
      <circle cx={x + 50} cy={cy} r={4.5} className="fill-foreground" />
      <line x1={x} y1={cy} x2={x + (on ? 50 : 44)} y2={on ? cy : cy - 22} strokeWidth={4} strokeLinecap="round" className={on ? "stroke-success" : "stroke-foreground"} />
      <text x={x + 25} y={cy + 20} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-bold">
        {label} = {on ? 1 : 0}
      </text>
    </g>
  );
  const L = (d: string, on: boolean) => <path d={d} fill="none" strokeWidth={2.6} strokeLinejoin="round" className={wire(on)} />;
  const cap = { OR: "সমান্তরালে দুটি সুইচ: যেকোনো একটি চাপলেই বাতি জ্বলে — এটাই OR", AND: "সারিতে দুটি সুইচ: দুটিই চাপলে তবেই বাতি জ্বলে — এটাই AND", NOT: "সুইচ চাপলে বিদ্যুৎ বাতিকে এড়িয়ে সহজ পথে চলে যায়, বাতি নেভে — এটাই NOT" }[kind];
  return (
    <FigFrame caption={`${cap}। সুইচে ট্যাপ করো।`}>
      <svg viewBox="0 0 360 210" className={svg} role="group" aria-label={cap}>
        {kind === "OR" && (
          <>
            {L("M 40 88 V 60 H 100", a || b)}
            {L("M 100 60 V 40 H 130", a)}
            {L("M 100 60 V 104 H 130", b)}
            {L("M 180 40 H 212 V 60", a)}
            {L("M 180 104 H 212 V 60", b)}
            {L("M 212 60 H 300 V 82", y)}
            {sw(130, 40, a, "A", () => setA(!a))}
            {sw(130, 104, b, "B", () => setB(!b))}
          </>
        )}
        {kind === "AND" && (
          <>
            {L("M 40 88 V 50 H 90", true)}
            {L("M 140 50 H 180", a)}
            {L("M 230 50 H 300 V 82", y)}
            {sw(90, 50, a, "A", () => setA(!a))}
            {sw(180, 50, b, "B", () => setB(!b))}
          </>
        )}
        {kind === "NOT" && (
          <>
            {L("M 40 88 V 40 H 70 M 110 40 H 190", true)}
            <polyline points="70,40 74,30 82,50 90,30 98,50 106,30 110,40" fill="none" className="stroke-foreground" strokeWidth={2.4} />
            <text x={90} y={22} textAnchor="middle" className={t12}>
              রোধ
            </text>
            {L("M 190 40 H 300 V 82", y)}
            {L("M 190 40 V 62", a)}
            {L("M 190 112 V 180", a)}
            <g role="button" tabIndex={0} aria-pressed={a} aria-label="সুইচ A" className="cursor-pointer outline-none" onClick={() => setA(!a)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setA(!a))}>
              <rect x={150} y={52} width={80} height={70} fill="transparent" />
              <circle cx={190} cy={62} r={4.5} className="fill-foreground" />
              <circle cx={190} cy={112} r={4.5} className="fill-foreground" />
              <line x1={190} y1={112} x2={a ? 190 : 212} y2={a ? 62 : 68} strokeWidth={4} strokeLinecap="round" className={a ? "stroke-success" : "stroke-foreground"} />
              <text x={180} y={92} textAnchor="end" className="fill-foreground font-mono text-[13px] font-bold">
                A = {a ? 1 : 0}
              </text>
            </g>
          </>
        )}
        {/* battery */}
        <line x1={22} x2={58} y1={90} y2={90} className="stroke-foreground" strokeWidth={3} />
        <line x1={30} x2={50} y1={102} y2={102} className="stroke-foreground" strokeWidth={5} />
        <text x={62} y={101} className={t12}>
          ব্যাটারি
        </text>
        {L("M 40 104 V 180 H 300 V 132", y || (kind === "NOT" && a))}
        {/* bulb */}
        {y && <circle cx={300} cy={106} r={36} className="fill-warning/25" />}
        <circle cx={300} cy={106} r={24} strokeWidth={2.4} className={cn("stroke-foreground transition-colors", y ? "fill-warning" : "fill-card")} />
        <path d="M 290 112 L 295 98 L 300 110 L 305 98 L 310 112" fill="none" className="stroke-foreground" strokeWidth={2} />
        <text x={300} y={160} textAnchor="middle" className="fill-foreground font-mono text-[14px] font-bold" stroke="var(--card)" strokeWidth={4} paintOrder="stroke">
          Y = {y ? 1 : 0}
        </text>
      </svg>
    </FigFrame>
  );
}

const WAVE_A = "0011010";
const WAVE_B = "0101100";
const EXPR: Record<GateKind, string> = { AND: "AB", OR: "A+B", NOT: "A'", NAND: "(AB)'", NOR: "(A+B)'", XOR: "A⊕B", XNOR: "(A⊕B)'" };

/** Timing diagram: the inputs over time and what one or more gates give at each moment. */
export function GateWave({ kinds = ["AND"] }: { kinds?: GateKind[] }) {
  const one = kinds.every((k) => k === "NOT");
  const a = [...WAVE_A].map((x) => x === "1");
  const b = [...WAVE_B].map((x) => x === "1");
  const rows: { name: string; bits: boolean[]; out?: boolean }[] = [{ name: "A", bits: a }, ...(one ? [] : [{ name: "B", bits: b }]), ...kinds.map((k) => ({ name: EXPR[k], bits: a.map((x, i) => gate(k, k === "NOT" ? [x] : [x, b[i]])), out: true }))];
  const X0 = 66;
  const S = 41;
  const H = rows.length * 52 + 22;
  return (
    <FigFrame caption={`সময়ের সঙ্গে ইনপুট বদলালে ${kinds.join(", ")} গেটের আউটপুট — প্রতিটি খাড়া ঘরে ওপর থেকে নিচে পড়ো`}>
      <svg viewBox={`0 0 360 ${H}`} className={svg} role="img" aria-label="ডিজিটাল তরঙ্গচিত্র">
        {a.map((_, i) => (
          <line key={i} x1={X0 + i * S} x2={X0 + i * S} y1={8} y2={H - 18} className="stroke-border" strokeDasharray="3 4" />
        ))}
        {rows.map((r, k) => {
          const base = 44 + k * 52;
          const pts = r.bits.flatMap((v, i) => [`${X0 + i * S},${v ? base - 26 : base}`, `${X0 + (i + 1) * S},${v ? base - 26 : base}`]);
          return (
            <g key={r.name}>
              <text x={58} y={base - 8} textAnchor="end" className={cn("font-mono text-[13px] font-bold", r.out ? "fill-primary" : "fill-foreground")}>
                <BarText>{r.name}</BarText>
              </text>
              {r.out && r.bits.map((v, i) => v && <rect key={i} x={X0 + i * S} y={base - 26} width={S} height={26} className="fill-success/20" />)}
              <polyline points={pts.join(" ")} fill="none" strokeWidth={2.6} strokeLinejoin="round" className={r.out ? "stroke-success" : "stroke-foreground"} />
              {r.bits.map((v, i) => (
                <text key={i} x={X0 + i * S + S / 2} y={base - 9} textAnchor="middle" className="fill-muted-foreground font-mono text-[12px] font-bold">
                  {v ? 1 : 0}
                </text>
              ))}
            </g>
          );
        })}
        <text x={X0 + 3.5 * S} y={H - 6} textAnchor="middle" className={t12}>
          সময় →
        </text>
      </svg>
    </FigFrame>
  );
}

/** The seven gates in their families. */
export function GateTree() {
  const chipBox = (x: number, y: number, w: number, label: string, tone: string, text = "fill-foreground") => (
    <g key={label}>
      <rect x={x} y={y} width={w} height={32} rx={10} className={tone} strokeWidth={1.5} />
      <text x={x + w / 2} y={y + 21} textAnchor="middle" className={`${text} text-[13px] font-bold`}>
        {label}
      </text>
    </g>
  );
  const line = (d: string) => <path key={d} d={d} fill="none" className="stroke-foreground/50" strokeWidth={1.8} />;
  return (
    <FigFrame caption="লজিক গেটের শ্রেণিবিভাগ — তিনটি মৌলিক, চারটি যৌগিক">
      <svg viewBox="0 0 360 232" className={svg} role="img" aria-label="লজিক গেটের শ্রেণিবিভাগ">
        {line("M 180 38 V 54 M 66 72 V 54 H 262 V 72")}
        {line("M 262 104 V 120 M 208 136 V 120 H 316 V 136")}
        {line("M 66 104 V 184 M 26 192 V 184 H 106 V 192")}
        {line("M 208 168 V 184 M 178 192 V 184 H 234 V 192")}
        {line("M 316 168 V 184 M 290 192 V 184 H 336 V 192")}
        {chipBox(120, 6, 120, "লজিক গেট", "fill-foreground", "fill-background")}
        {chipBox(16, 72, 100, "মৌলিক", "fill-success/20 stroke-success")}
        {chipBox(212, 72, 100, "যৌগিক", "fill-warning/20 stroke-warning")}
        {chipBox(160, 136, 96, "সর্বজনীন", box)}
        {chipBox(272, 136, 82, "বিশেষ", box)}
        {[
          ["AND", 4, 40],
          ["OR", 48, 36],
          ["NOT", 88, 40],
          ["NAND", 150, 50],
          ["NOR", 208, 46],
          ["XOR", 264, 42],
          ["XNOR", 310, 48],
        ].map(([l, x, w]) => chipBox(Number(x), 192, Number(w), String(l), Number(x) < 130 ? "fill-success/10 stroke-success" : "fill-warning/10 stroke-warning"))}
      </svg>
    </FigFrame>
  );
}

/** De Morgan in sets: both sides of the law shade the same region. */
export function DemorganVenn({ law = 1 }: { law?: 1 | 2 }) {
  const id = `dm${law}`;
  const pane = (ox: number, title: string, body: ReactNode) => (
    <g transform={`translate(${ox} 0)`}>
      <text x={82} y={18} textAnchor="middle" className="fill-foreground font-mono text-[14px] font-bold">
        <BarText>{title}</BarText>
      </text>
      {body}
      <circle cx={62} cy={82} r={36} fill="none" className="stroke-foreground" strokeWidth={2} />
      <circle cx={102} cy={82} r={36} fill="none" className="stroke-foreground" strokeWidth={2} />
      <rect x={4} y={28} width={156} height={108} rx={10} fill="none" className="stroke-foreground" strokeWidth={2} />
      <text x={44} y={87} textAnchor="middle" className="fill-foreground text-[14px] font-bold" stroke="var(--card)" strokeWidth={3} paintOrder="stroke">
        A
      </text>
      <text x={120} y={87} textAnchor="middle" className="fill-foreground text-[14px] font-bold" stroke="var(--card)" strokeWidth={3} paintOrder="stroke">
        B
      </text>
    </g>
  );
  const all = <rect x={4} y={28} width={156} height={108} rx={10} className="fill-success/45" />;
  const cut = (cx: number) => <circle cx={cx} cy={82} r={36} className="fill-card" />;
  return (
    <FigFrame caption={law === 1 ? "প্রথম সূত্র: দুই বৃত্তেরই বাইরের অংশ — বাঁ আর ডান দুই পক্ষে একই এলাকা রং হয়" : "দ্বিতীয় সূত্র: মাঝের মিলিত অংশটুকু ছাড়া বাকি সব — দুই পক্ষে একই এলাকা"}>
      <svg viewBox="0 0 360 172" className={svg} role="img" aria-label="ভেন চিত্রে ডি মরগানের সূত্র">
        <defs>
          <clipPath id={`${id}a`}>
            <circle cx={62} cy={82} r={36} />
          </clipPath>
          <pattern id={`${id}h`} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line y2={7} className="stroke-verified" strokeWidth={3} />
          </pattern>
          <pattern id={`${id}k`} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <line y2={7} className="stroke-warning" strokeWidth={3} />
          </pattern>
          <mask id={`${id}na`}>
            <rect x={4} y={28} width={156} height={108} rx={10} fill="white" />
            <circle cx={62} cy={82} r={36} fill="black" />
          </mask>
          <mask id={`${id}nb`}>
            <rect x={4} y={28} width={156} height={108} rx={10} fill="white" />
            <circle cx={102} cy={82} r={36} fill="black" />
          </mask>
        </defs>
        {pane(
          4,
          law === 1 ? "(A+B)'" : "(AB)'",
          law === 1 ? (
            <>
              {all}
              {cut(62)}
              {cut(102)}
            </>
          ) : (
            <>
              {all}
              <circle cx={102} cy={82} r={36} clipPath={`url(#${id}a)`} className="fill-card" />
            </>
          ),
        )}
        <text x={180} y={88} textAnchor="middle" className="fill-foreground text-[18px] font-bold">
          =
        </text>
        {pane(
          192,
          law === 1 ? "A' · B'" : "A' + B'",
          <>
            <rect x={4} y={28} width={156} height={108} fill={`url(#${id}h)`} mask={`url(#${id}na)`} opacity={0.75} />
            <rect x={4} y={28} width={156} height={108} fill={`url(#${id}k)`} mask={`url(#${id}nb)`} opacity={0.75} />
          </>,
        )}
        <g>
          <rect x={194} y={147} width={14} height={14} fill={`url(#${id}h)`} />
          <text x={213} y={159} className={t12}>
            <BarText>{"A'"}</BarText>
          </text>
          <rect x={234} y={147} width={14} height={14} fill={`url(#${id}k)`} />
          <text x={253} y={159} className={t12}>
            <BarText>{"B'"}</BarText>
          </text>
          <text x={272} y={159} className={t12}>
            {law === 1 ? "দুই দাগ যেখানে" : "যেকোনো দাগ"}
          </text>
        </g>
      </svg>
    </FigFrame>
  );
}

/** A in parallel with (A in series with B): B never decides anything, so A + AB = A. */
export function AbsorbSwitch() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(true);
  const L = (d: string, on: boolean) => <path d={d} fill="none" strokeWidth={2.6} strokeLinejoin="round" className={wire(on)} />;
  const arm = (x: number, y: number, on: boolean, label: string) => (
    <g>
      <circle cx={x} cy={y} r={4.5} className="fill-foreground" />
      <circle cx={x + 46} cy={y} r={4.5} className="fill-foreground" />
      <line x1={x} y1={y} x2={x + (on ? 46 : 40)} y2={on ? y : y - 20} strokeWidth={4} strokeLinecap="round" className={on ? "stroke-success" : "stroke-foreground"} />
      <text x={x + 23} y={y + 20} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-bold">
        {label}
      </text>
    </g>
  );
  return (
    <FigFrame caption="ওপরের পথে A, নিচের পথে A আর B। A চালু থাকলে ওপরের পথই যথেষ্ট, A বন্ধ থাকলে দুই পথই কাটা; B কিছুই বদলায় না">
      <svg viewBox="0 0 360 172" className={svg} role="img" aria-label="A + AB বর্তনী: বাতি শুধু A-এর ওপর নির্ভর করে">
        {L("M 20 70 H 60 M 60 70 V 36 H 112", true)}
        {L("M 60 70 V 120 H 80", true)}
        {L("M 158 36 H 236 V 70", a)}
        {L("M 126 120 H 156", a)}
        {L("M 202 120 H 236 V 70", a && b)}
        {L("M 236 70 H 288", a)}
        {arm(112, 36, a, "A")}
        {arm(80, 120, a, "A")}
        {arm(156, 120, b, "B")}
        <circle cx={20} cy={70} r={5} className="fill-success" />
        {a && <circle cx={312} cy={70} r={35} className="fill-warning/25" />}
        <circle cx={312} cy={70} r={24} strokeWidth={2.4} className={cn("stroke-foreground transition-colors", a ? "fill-warning" : "fill-card")} />
        <path d="M 302 76 L 307 62 L 312 74 L 317 62 L 322 76" fill="none" className="stroke-foreground" strokeWidth={2} />
        <text x={300} y={128} textAnchor="middle" className="fill-foreground font-mono text-[14px] font-bold">
          A + AB = {a ? 1 : 0}
        </text>
      </svg>
      <Controls>
        <BitKey label="A" on={a} onClick={() => setA(!a)} />
        <BitKey label="B" on={b} onClick={() => setB(!b)} />
      </Controls>
    </FigFrame>
  );
}

/** A + A'B = A + B as areas: the part of B inside A is already counted. */
export function AidVenn() {
  const [k, setK] = useState(2);
  const views = [
    { key: "A", note: "A বৃত্তের পুরোটা" },
    { key: "A'B", note: "B-এর যে অংশ A-এর বাইরে" },
    { key: "A + A'B", note: "দুটি জুড়লে দুই বৃত্তেরই পুরোটা, অর্থাৎ A + B" },
  ];
  return (
    <FigFrame caption="সহায়ক উপপাদ্য ভেন চিত্রে: বোতাম টিপে এক এক করে অংশগুলো দেখো">
      <svg viewBox="0 0 360 176" className={svg} role="img" aria-label={views[k].note}>
        <defs>
          <mask id="aid-out">
            <rect width={360} height={176} fill="white" />
            <circle cx={145} cy={88} r={62} fill="black" />
          </mask>
        </defs>
        <rect x={20} y={8} width={320} height={160} rx={14} className="fill-card stroke-border" strokeWidth={1.6} />
        {k !== 0 && <circle cx={215} cy={88} r={62} mask="url(#aid-out)" className="fill-warning/40" />}
        {k !== 1 && <circle cx={145} cy={88} r={62} className="fill-success/40" />}
        <circle cx={145} cy={88} r={62} fill="none" className="stroke-foreground" strokeWidth={2.2} />
        <circle cx={215} cy={88} r={62} fill="none" className="stroke-foreground" strokeWidth={2.2} />
        <text x={115} y={94} textAnchor="middle" className="fill-foreground text-[17px] font-bold">
          A
        </text>
        <text x={245} y={94} textAnchor="middle" className="fill-foreground text-[17px] font-bold">
          B
        </text>
      </svg>
      <p className="mt-2 text-center text-sm font-semibold">
        <M>{`${views[k].key}: ${views[k].note}`}</M>
      </p>
      <Controls>
        {views.map((v, i) => (
          <button key={v.key} type="button" aria-pressed={i === k} className={i === k ? primary : soft} onClick={() => setK(i)}>
            <M>{v.key}</M>
          </button>
        ))}
      </Controls>
    </FigFrame>
  );
}

/** Duality: swap the operators and the constants, the letters stay. */
export function DualitySwap() {
  const rows: [string, string][] = [
    ["A + 0 = A", "A · 1 = A"],
    ["A + 1 = 1", "A · 0 = 0"],
    ["A + A' = 1", "A · A' = 0"],
    ["A + AB = A", "A(A + B) = A"],
  ];
  return (
    <FigFrame caption="দ্বৈত নীতি: + আর · অদলবদল, 0 আর 1 অদলবদল; চলক যেমন ছিল তেমনই থাকে">
      <div className="mx-auto flex max-w-lg flex-col gap-2">
        <div className="flex flex-wrap justify-center gap-2 text-sm font-bold">
          <span className="rounded-full bg-foreground px-3 py-1 text-background">+ ⇄ ·</span>
          <span className="rounded-full bg-foreground px-3 py-1 text-background">0 ⇄ 1</span>
        </div>
        {rows.map(([l, r]) => (
          <div key={l} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
            <span className="rounded-2xl border border-border bg-card px-2 py-2.5">
              <M>{l}</M>
            </span>
            <span className="text-muted-foreground" aria-label="দ্বৈত রূপ">
              ⇄
            </span>
            <span className="rounded-2xl border border-border bg-card px-2 py-2.5">
              <M>{r}</M>
            </span>
          </div>
        ))}
      </div>
    </FigFrame>
  );
}

/** Set the output column by hand and read the function off it, as SOP and as POS. */
export function SopBuilder() {
  const [f, setF] = useState([false, true, true, false]);
  const rows = [0, 1, 2, 3].map((m) => ({ a: m >> 1, b: m & 1 }));
  const min = rows.map(({ a, b }) => `${a ? "A" : "A'"}${b ? "B" : "B'"}`);
  const max = rows.map(({ a, b }) => `(${a ? "A'" : "A"} + ${b ? "B'" : "B"})`);
  const sop = min.filter((_, i) => f[i]).join(" + ") || "0";
  const zeros = max.filter((_, i) => !f[i]);
  const pos = zeros.length === 1 ? zeros[0].slice(1, -1) : zeros.join("") || "1";
  return (
    <FigFrame caption="F কলামে ট্যাপ করে 0/1 বদলাও: 1-এর সারি থেকে SOP আর 0-এর সারি থেকে POS তৈরি হবে">
      <div className="mx-auto max-w-lg">
        <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-2xl border border-border bg-card text-center">
          <thead>
            <tr className="bg-muted text-sm">
              {["A", "B", "F", "মিনটার্ম", "ম্যাক্সটার্ম"].map((h) => (
                <th key={h} className="px-1 py-2 font-bold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ a, b }, i) => (
              <tr key={i}>
                <td className="border-t border-border/60 font-mono">{a}</td>
                <td className="border-t border-border/60 font-mono">{b}</td>
                <td className="border-t border-border/60 py-1">
                  <button type="button" aria-pressed={f[i]} aria-label={`A=${a}, B=${b} হলে F`} onClick={() => setF((x) => x.map((v, k) => (k === i ? !v : v)))} className={cn("size-10 rounded-xl font-mono text-base font-bold transition active:scale-95", f[i] ? "bg-success text-background" : "bg-muted")}>
                    {f[i] ? 1 : 0}
                  </button>
                </td>
                <td className="border-t border-border/60">{f[i] ? <M>{min[i]}</M> : <span className="text-muted-foreground">–</span>}</td>
                <td className="border-t border-border/60">{!f[i] ? <M>{max[i]}</M> : <span className="text-muted-foreground">–</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <p className="rounded-2xl bg-success/15 px-3 py-2.5">
            <b className="text-xs">SOP</b> <M>{`F = ${sop}`}</M>
          </p>
          <p className="rounded-2xl bg-verified/15 px-3 py-2.5">
            <b className="text-xs">POS</b> <M>{`F = ${pos}`}</M>
          </p>
        </div>
      </div>
    </FigFrame>
  );
}

/** One lamp, two switches (top and bottom of the stairs): XNOR in daily life. */
export function StairSwitch() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(false);
  const on = a === b;
  const sy = (v: boolean) => (v ? 116 : 60);
  return (
    <FigFrame caption="সিঁড়ির বাতি: নিচের বা ওপরের যেকোনো সুইচ টিপলেই বাতির অবস্থা উল্টে যায়। দুই সুইচ একই দিকে থাকলে পথ জোড়া লাগে, তাই L = (A ⊕ B)'">
      <svg viewBox="0 0 360 180" className={svg} role="img" aria-label="দুই সুইচে সিঁড়ির বাতি">
        <path d="M 14 88 H 66" className={wire(true)} strokeWidth={3} fill="none" />
        <path d="M 116 60 H 200" className={wire(!a)} strokeWidth={3} fill="none" />
        <path d="M 116 116 H 200" className={wire(a)} strokeWidth={3} fill="none" />
        <path d="M 250 88 H 292" className={wire(on)} strokeWidth={3} fill="none" />
        <line x1={66} y1={88} x2={116} y2={sy(a)} strokeWidth={4.5} strokeLinecap="round" className="stroke-foreground" />
        <line x1={250} y1={88} x2={200} y2={sy(b)} strokeWidth={4.5} strokeLinecap="round" className="stroke-foreground" />
        {[
          [66, 88],
          [116, 60],
          [116, 116],
          [200, 60],
          [200, 116],
          [250, 88],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r={5} className="fill-foreground" />
        ))}
        <text x={14} y={76} className={t12}>
          বিদ্যুৎ
        </text>
        <text x={158} y={50} textAnchor="middle" className={t13}>
          0
        </text>
        <text x={158} y={136} textAnchor="middle" className={t13}>
          1
        </text>
        <text x={91} y={160} textAnchor="middle" className={t13}>
          নিচের সুইচ A
        </text>
        <text x={225} y={160} textAnchor="middle" className={t13}>
          ওপরের সুইচ B
        </text>
        {on && <circle cx={318} cy={88} r={36} className="fill-warning/25" />}
        <circle cx={318} cy={88} r={25} strokeWidth={2.4} className={cn("stroke-foreground transition-colors", on ? "fill-warning" : "fill-card")} />
        <text x={318} y={93} textAnchor="middle" className="fill-foreground font-mono text-[14px] font-bold">
          {on ? 1 : 0}
        </text>
      </svg>
      <Controls>
        <BitKey label="A" on={a} onClick={() => setA(!a)} />
        <BitKey label="B" on={b} onClick={() => setB(!b)} />
      </Controls>
    </FigFrame>
  );
}

/** Press a key: the 8-to-3 encoder turns the key's line into its three-bit code. */
export function EncoderKeys() {
  const [k, setK] = useState(5);
  const bits = [(k >> 2) & 1, (k >> 1) & 1, k & 1];
  const eq = ["E₄+E₅+E₆+E₇", "E₂+E₃+E₆+E₇", "E₁+E₃+E₅+E₇"];
  const y = (i: number) => 22 + i * 27;
  const oy = [58, 116, 174];
  return (
    <FigFrame caption="৮ থেকে ৩ লাইন এনকোডার: যে লাইন সক্রিয়, তার নম্বরের বাইনারি আউটপুটে আসে। নিচের বোতাম চাপো।">
      <svg viewBox="0 0 360 236" className={svg} role="img" aria-label={`E${k} সক্রিয়, আউটপুট ${bits.join("")}`}>
        <rect x={104} y={8} width={76} height={214} rx={14} className="fill-foreground" />
        <text x={142} y={112} textAnchor="middle" className="fill-background text-[13px] font-bold">
          এনকোডার
        </text>
        <text x={142} y={132} textAnchor="middle" className="fill-background/75 font-mono text-[13px]">
          8 → 3
        </text>
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i}>
            <line x1={62} x2={104} y1={y(i)} y2={y(i)} strokeWidth={i === k ? 4 : 2} className={wire(i === k)} />
            <text x={34} y={y(i) + 5} textAnchor="end" className={cn("font-mono text-[13px] font-bold", i === k ? "fill-success" : "fill-foreground")}>
              E{"₀₁₂₃₄₅₆₇"[i]}
            </text>
            <text x={52} y={y(i) + 5} textAnchor="middle" className={cn("font-mono text-[13px]", i === k ? "fill-success font-bold" : "fill-muted-foreground")}>
              {i === k ? 1 : 0}
            </text>
          </g>
        ))}
        {bits.map((b, i) => (
          <g key={i}>
            <line x1={180} x2={214} y1={oy[i]} y2={oy[i]} strokeWidth={3} className={wire(!!b)} />
            <circle cx={230} cy={oy[i]} r={16} strokeWidth={2} className={b ? "fill-success stroke-success" : box} />
            <text x={230} y={oy[i] + 5} textAnchor="middle" className={cn("font-mono text-[15px] font-bold", b ? "fill-white" : "fill-foreground")}>
              {b}
            </text>
            <text x={252} y={oy[i] - 2} className={t13}>
              {"XYZ"[i]}
            </text>
            <text x={252} y={oy[i] + 14} className="fill-muted-foreground font-mono text-[12px]">
              {eq[i]}
            </text>
          </g>
        ))}
      </svg>
      <div className="mx-auto mt-3 grid max-w-md grid-cols-8 gap-1.5">
        {Array.from({ length: 8 }, (_, i) => (
          <button key={i} type="button" aria-pressed={i === k} onClick={() => setK(i)} className={cn("h-11 rounded-xl font-mono text-base font-bold transition active:scale-95", i === k ? "bg-success text-background" : "bg-muted hover:bg-muted/70")}>
            {i}
          </button>
        ))}
      </div>
    </FigFrame>
  );
}

const SEG: Record<string, [number, number, number, number]> = { a: [22, 8, 56, 10], b: [80, 16, 10, 52], c: [80, 76, 10, 52], d: [22, 126, 56, 10], e: [10, 76, 10, 52], f: [10, 16, 10, 52], g: [22, 67, 56, 10] };
const ON = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];

/** A BCD digit in, seven segments out: a decoder driving a display. */
export function SevenSegment() {
  const [n, setN] = useState(5);
  const bits = n.toString(2).padStart(4, "0");
  return (
    <FigFrame caption="BCD থেকে সেভেন সেগমেন্ট ডিকোডার: ৪ বিটের কোড ঢোকে, কোন কোন দাগ জ্বলবে তা বেরোয়। ঘড়ি ও ক্যালকুলেটরে এভাবেই অঙ্ক দেখা যায়।">
      <svg viewBox="0 0 360 176" className={svg} role="img" aria-label={`${bits} ঢুকলে ${n} দেখা যায়`}>
        {[...bits].map((b, i) => (
          <g key={i}>
            <text x={16} y={45 + i * 32} textAnchor="middle" className={t12}>
              {8 >> i}
            </text>
            <rect x={28} y={26 + i * 32} width={28} height={28} rx={8} strokeWidth={1.5} className={b === "1" ? "fill-success stroke-success" : box} />
            <text x={42} y={46 + i * 32} textAnchor="middle" className={cn("font-mono text-[15px] font-bold", b === "1" ? "fill-white" : "fill-foreground")}>
              {b}
            </text>
            <line x1={56} x2={100} y1={40 + i * 32} y2={40 + i * 32} strokeWidth={3} className={wire(b === "1")} />
          </g>
        ))}
        <rect x={100} y={14} width={76} height={148} rx={14} className="fill-foreground" />
        <text x={138} y={92} textAnchor="middle" className="fill-background text-[13px] font-bold">
          ডিকোডার
        </text>
        {[..."abcdefg"].map((s, i) => (
          <g key={s}>
            <line x1={176} x2={212} y1={26 + i * 20.5} y2={26 + i * 20.5} strokeWidth={2.6} className={wire(ON[n].includes(s))} />
            <text x={222} y={30 + i * 20.5} textAnchor="middle" className={cn("font-mono text-[12px] font-bold", ON[n].includes(s) ? "fill-success" : "fill-muted-foreground")}>
              {s}
            </text>
          </g>
        ))}
        <g transform="translate(244 16)">
          <rect x={-4} y={-6} width={108} height={156} rx={14} className="fill-foreground" />
          {Object.entries(SEG).map(([s, [x, y, w, h]]) => (
            <rect key={s} x={x} y={y} width={w} height={h} rx={5} className={cn("transition-colors", ON[n].includes(s) ? "fill-warning" : "fill-background/15")} />
          ))}
        </g>
      </svg>
      <div className="mx-auto mt-3 grid max-w-md grid-cols-5 gap-1.5 sm:grid-cols-10">
        {ON.map((_, i) => (
          <button key={i} type="button" aria-pressed={i === n} onClick={() => setN(i)} className={cn("h-11 rounded-xl font-mono text-base font-bold transition active:scale-95", i === n ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
            {i}
          </button>
        ))}
      </div>
    </FigFrame>
  );
}

/** Four full adders in a row: the carry of each goes to the next on its left. */
export function RippleAdder() {
  const [a, setA] = useState([1, 0, 1, 1]);
  const [b, setB] = useState([0, 1, 1, 0]);
  const c = [0, 0, 0, 0, 0]; // c[i] = carry into column i counted from the right
  const s = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const t = a[3 - i] + b[3 - i] + c[i];
    s[3 - i] = t % 2;
    c[i + 1] = t > 1 ? 1 : 0;
  }
  const x = (k: number) => 44 + k * 80;
  const bit = (v: number, cx: number, y: number, label: string, flip?: () => void) => (
    <g {...(flip ? { role: "button", tabIndex: 0, "aria-label": `${label} = ${v}`, onClick: flip, onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), flip()) } : {})} className={flip ? "cursor-pointer outline-none" : undefined}>
      {flip && <rect x={cx - 17} y={y - 22} width={34} height={54} fill="transparent" />}
      <rect x={cx - 13} y={y} width={26} height={28} rx={7} strokeWidth={1.6} className={v ? "fill-success stroke-success" : "fill-card stroke-foreground/60"} />
      <text x={cx} y={y + 19} textAnchor="middle" className={cn("font-mono text-[14px] font-bold", v ? "fill-white" : "fill-foreground")}>
        {v}
      </text>
      <text x={cx} y={y - 5} textAnchor="middle" className="fill-foreground font-mono text-[12px] font-bold">
        {label}
      </text>
    </g>
  );
  const num = (bits: number[]) => parseInt(bits.join(""), 2);
  const sub = (i: number) => "₁₂₃₄"[i];
  return (
    <FigFrame caption={`${a.join("")} + ${b.join("")} = ${c[4]}${s.join("")} (দশমিকে ${num(a)} + ${num(b)} = ${num([c[4], ...s])}) — ওপরের বিটে ট্যাপ করে সংখ্যা বদলাও`}>
      <svg viewBox="0 0 360 236" className={svg} role="group" aria-label="৪ বিটের প্যারালাল অ্যাডার">
        {[0, 1, 2, 3].map((k) => {
          const i = 3 - k; // column from the right
          return (
            <g key={k}>
              <line x1={x(k) + 12} x2={x(k) + 12} y1={48} y2={88} strokeWidth={2.4} className={wire(!!a[k])} />
              <line x1={x(k) + 44} x2={x(k) + 44} y1={48} y2={88} strokeWidth={2.4} className={wire(!!b[k])} />
              <line x1={x(k) + 28} x2={x(k) + 28} y1={134} y2={200} strokeWidth={2.4} className={wire(!!s[k])} />
              <rect x={x(k)} y={88} width={56} height={46} rx={12} className="fill-foreground" />
              <text x={x(k) + 28} y={116} textAnchor="middle" className="fill-background text-[13px] font-bold">
                {i === 0 ? "H/A" : "F/A"}
              </text>
              {bit(a[k], x(k) + 12, 22, `A${sub(i)}`, () => setA((v) => v.map((q, j) => (j === k ? 1 - q : q))))}
              {bit(b[k], x(k) + 44, 22, `B${sub(i)}`, () => setB((v) => v.map((q, j) => (j === k ? 1 - q : q))))}
              {k > 0 && (
                <>
                  <line x1={x(k)} x2={x(k) - 24} y1={111} y2={111} strokeWidth={3} className={wire(!!c[i + 1])} />
                  <text x={x(k) - 12} y={103} textAnchor="middle" className={cn("font-mono text-[12px] font-bold", c[i + 1] ? "fill-success" : "fill-muted-foreground")}>
                    {c[i + 1]}
                  </text>
                </>
              )}
              {bit(s[k], x(k) + 28, 200, "")}
              <text x={x(k) + 46} y={219} className="fill-foreground font-mono text-[12px] font-bold">
                S{sub(i)}
              </text>
            </g>
          );
        })}
        <polyline points={`44,111 20,111 20,200`} fill="none" strokeWidth={3} className={wire(!!c[4])} />
        {bit(c[4], 20, 200, "")}
        <text x={9} y={170} textAnchor="middle" className="fill-foreground font-mono text-[12px] font-bold" stroke="var(--card)" strokeWidth={4} paintOrder="stroke">
          C₄
        </text>
      </svg>
    </FigFrame>
  );
}

/** A flip-flop box with its D, clock and Q. */
function FF({ x, y, q, name, w = 62 }: { x: number; y: number; q: number; name: string; w?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={64} rx={10} strokeWidth={2} className={cn("transition-colors", q ? "fill-success/25 stroke-success" : "fill-card stroke-foreground/70")} />
      <text x={x + w / 2} y={y + 38} textAnchor="middle" className="fill-foreground font-mono text-[22px] font-bold">
        {q}
      </text>
      <path d={`M ${x + w / 2 - 7} ${y + 64} L ${x + w / 2} ${y + 54} L ${x + w / 2 + 7} ${y + 64}`} fill="none" className="stroke-foreground/70" strokeWidth={1.8} />
      <text x={x + w / 2} y={y - 7} textAnchor="middle" className="fill-foreground font-mono text-[12.5px] font-bold">
        {name}
      </text>
    </g>
  );
}

/** D flip-flop: Q takes D only when the clock ticks, and holds it otherwise. */
export function FlipFlop() {
  const [d, setD] = useState(1);
  const [q, setQ] = useState(0);
  const [n, setN] = useState(0);
  return (
    <FigFrame caption="D ফ্লিপ-ফ্লপ: D বদলালেই Q বদলায় না; ক্লক পালস এলে তবেই Q নতুন মান নেয় আর পরের পালস পর্যন্ত ধরে রাখে">
      <svg viewBox="0 0 360 168" className={svg} role="img" aria-label={`D=${d}, Q=${q}`}>
        <path d="M 60 62 H 126" className={wire(!!d)} strokeWidth={3} fill="none" />
        <path d="M 60 124 H 126" className="stroke-foreground/60" strokeWidth={3} fill="none" />
        <path d="M 234 62 H 296" className={wire(!!q)} strokeWidth={3} fill="none" />
        <path d="M 234 124 H 296" className={wire(!q)} strokeWidth={3} fill="none" />
        <rect x={126} y={26} width={108} height={130} rx={16} strokeWidth={2.2} className={cn("transition-colors", q ? "fill-success/25 stroke-success" : "fill-card stroke-foreground")} />
        <text x={138} y={67} className={t13}>
          D
        </text>
        <path d="M 126 114 L 140 124 L 126 134" fill="none" className="stroke-foreground" strokeWidth={2} />
        <text x={146} y={129} className={t13}>
          CLK
        </text>
        <text x={222} y={67} textAnchor="end" className={t13}>
          Q
        </text>
        <text x={222} y={129} textAnchor="end" className={t13}>
          <BarText>{"Q'"}</BarText>
        </text>
        <text x={180} y={104} textAnchor="middle" className="fill-foreground font-mono text-[30px] font-bold">
          {q}
        </text>
        <text x={180} y={16} textAnchor="middle" className={t12}>
          ভেতরে জমা ১ বিট
        </text>
        {[
          [44, 62, d],
          [312, 62, q],
          [312, 124, 1 - q],
        ].map(([x, y, v]) => (
          <g key={`${x}${y}`}>
            <circle cx={x} cy={y} r={16} strokeWidth={2} className={v ? "fill-success stroke-success" : "fill-card stroke-foreground/60"} />
            <text x={x} y={y + 5} textAnchor="middle" className={cn("font-mono text-[15px] font-bold", v ? "fill-white" : "fill-foreground")}>
              {v}
            </text>
          </g>
        ))}
        <path d="M 22 132 h 10 v -16 h 12 v 16 h 12" fill="none" className="stroke-foreground" strokeWidth={2.4} />
      </svg>
      <Controls>
        <BitKey label="D" on={!!d} onClick={() => setD(1 - d)} />
        <button type="button" className={primary} onClick={() => (setQ(d), setN(n + 1))}>
          ক্লক পালস দাও ({n})
        </button>
      </Controls>
    </FigFrame>
  );
}

/** Two registers of four flip-flops: bits walk in one a pulse (shift), or all at once (parallel load). */
export function RegisterFig({ mode = "shift" }: { mode?: "shift" | "parallel" }) {
  const DATA = [1, 0, 1, 1];
  const [q, setQ] = useState([0, 0, 0, 0]);
  const [n, setN] = useState(0);
  const [input, setInput] = useState(DATA);
  const shift = mode === "shift";
  // Serial data goes in from its right-hand (least significant) bit.
  const next = DATA[3 - n];
  const pulse = () => {
    if (shift) setQ([next, q[0], q[1], q[2]]);
    else setQ(input);
    setN(n + 1);
  };
  const done = shift && n >= 4;
  const x = (k: number) => 62 + k * 76;
  return (
    <FigFrame caption={shift ? "শিফট রেজিস্টার: প্রতি পালসে সব বিট এক ঘর ডানে সরে, বাঁ দিক দিয়ে নতুন একটি বিট ঢোকে। 1011 ঢুকতে ৪টি পালস লাগে।" : "প্যারালাল লোড রেজিস্টার: একটি মাত্র পালসে চারটি বিট একসঙ্গে জমা হয়। ওপরের বিট বদলে পালস দাও।"}>
      <svg viewBox="0 0 360 190" className={svg} role="img" aria-label={`রেজিস্টারে এখন ${q.join("")}`}>
        {shift ? (
          <>
            <text x={24} y={52} textAnchor="middle" className={t12}>
              ঢুকবে
            </text>
            <text x={24} y={84} textAnchor="middle" className="fill-foreground font-mono text-[20px] font-bold">
              {done ? "–" : next}
            </text>
            <path d="M 38 78 H 60" className="stroke-foreground/60" strokeWidth={2.6} fill="none" />
            {[0, 1, 2].map((k) => (
              <path key={k} d={`M ${x(k) + 62} 78 H ${x(k + 1)}`} strokeWidth={2.6} fill="none" className={wire(!!q[k])} />
            ))}
          </>
        ) : (
          input.map((b, k) => (
            <g key={k} role="button" tabIndex={0} aria-label={`ইনপুট I${3 - k} = ${b}`} className="cursor-pointer outline-none" onClick={() => setInput(input.map((v, j) => (j === k ? 1 - v : v)))} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setInput(input.map((v, j) => (j === k ? 1 - v : v))))}>
              <rect x={x(k) + 4} y={0} width={54} height={36} fill="transparent" />
              <rect x={x(k) + 18} y={2} width={26} height={26} rx={7} strokeWidth={1.6} className={b ? "fill-success stroke-success" : "fill-card stroke-foreground/60"} />
              <text x={x(k) + 31} y={20} textAnchor="middle" className={cn("font-mono text-[14px] font-bold", b ? "fill-white" : "fill-foreground")}>
                {b}
              </text>
            </g>
          ))
        )}
        {!shift && (
          <text x={30} y={20} textAnchor="middle" className={t12}>
            ইনপুট
          </text>
        )}
        {q.map((v, k) => (
          <FF key={k} x={x(k)} y={shift ? 46 : 52} q={v} name={shift ? `Q${"₀₁₂₃"[k]}` : `Q${"₃₂₁₀"[k]}`} />
        ))}
        <path d={`M 20 150 H ${x(3) + 31} ${[0, 1, 2, 3].map((k) => `M ${x(k) + 31} 150 V ${shift ? 110 : 116}`).join(" ")}`} className="stroke-foreground/60" strokeWidth={2.2} fill="none" />
        {[0, 1, 2].map((k) => (
          <circle key={k} cx={x(k) + 31} cy={150} r={3.4} className="fill-foreground/70" />
        ))}
        <text x={20} y={170} className={t13}>
          CLK
        </text>
        <text x={210} y={180} textAnchor="middle" className="fill-foreground font-mono text-[14px] font-bold">
          জমা আছে: {q.join("")}
        </text>
      </svg>
      <Controls>
        <button type="button" className={primary} onClick={pulse} disabled={done}>
          {shift ? (done ? "৪ বিট ঢোকা শেষ" : `${"১২৩৪"[n]} নম্বর পালস দাও`) : "ক্লক পালস দাও"}
        </button>
        <button type="button" className={soft} onClick={() => (setQ([0, 0, 0, 0]), setN(0))}>
          মুছে শুরু (CLEAR)
        </button>
      </Controls>
    </FigFrame>
  );
}

/** A three-bit ripple counter: each pulse adds one; the waves show every stage halving the one before. */
export function CounterFig() {
  const [n, setN] = useState(0);
  const [down, setDown] = useState(false);
  const bits = [(n >> 2) & 1, (n >> 1) & 1, n & 1];
  const x = (k: number) => 36 + k * 104;
  return (
    <FigFrame caption="৩ বিটের কাউন্টার: ৮টি অবস্থা (0–7), তাই MOD-8। 111-এর পরের পালসে আবার 000-এ ফেরে।">
      <svg viewBox="0 0 360 134" className={svg} role="img" aria-label={`কাউন্টারে ${n}`}>
        {bits.map((b, k) => (
          <g key={k}>
            <FF x={x(k)} y={28} q={b} name={`Q${"₂₁₀"[k]}`} w={80} />
            <text x={x(k) + 40} y={112} textAnchor="middle" className={t12}>
              স্থানীয় মান {4 >> k}
            </text>
          </g>
        ))}
      </svg>
      <p className="text-center font-mono text-lg font-bold" aria-live="polite">
        ({bits.join("")})<sub>2</sub> = {n}
      </p>
      <Controls>
        <button type="button" className={primary} onClick={() => setN((n + (down ? 7 : 1)) % 8)}>
          ক্লক পালস দাও
        </button>
        <button type="button" className={soft} aria-pressed={down} onClick={() => setDown(!down)}>
          {down ? "এখন: ডাউন (কমছে)" : "এখন: আপ (বাড়ছে)"}
        </button>
      </Controls>
    </FigFrame>
  );
}

/** Clock and the three counter outputs over eight pulses. */
export function CounterWave() {
  const X0 = 48;
  const S = 38;
  const rows = [
    { name: "Q₀", bit: 0 },
    { name: "Q₁", bit: 1 },
    { name: "Q₂", bit: 2 },
  ];
  return (
    <FigFrame caption="প্রতিটি ফ্লিপ-ফ্লপ আগেরটির অর্ধেক হারে বদলায়, তাই কাউন্টার দিয়ে ফ্রিকোয়েন্সি ভাগ করা যায়">
      <svg viewBox="0 0 360 214" className={svg} role="img" aria-label="কাউন্টারের তরঙ্গচিত্র">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={X0 + i * S} x2={X0 + i * S} y1={10} y2={188} className="stroke-border" strokeDasharray="3 4" />
        ))}
        <text x={40} y={34} textAnchor="end" className={t13}>
          CLK
        </text>
        <polyline points={Array.from({ length: 8 }, (_, i) => `${X0 + i * S},18 ${X0 + (i + 0.5) * S},18 ${X0 + (i + 0.5) * S},40 ${X0 + (i + 1) * S},40`).join(" ")} fill="none" className="stroke-foreground/70" strokeWidth={2} />
        {rows.map((r, k) => {
          const base = 86 + k * 46;
          return (
            <g key={r.name}>
              <text x={40} y={base - 7} textAnchor="end" className={t13}>
                {r.name}
              </text>
              <polyline
                points={Array.from({ length: 8 }, (_, i) => {
                  const y = (i >> r.bit) & 1 ? base - 24 : base;
                  return `${X0 + i * S},${y} ${X0 + (i + 1) * S},${y}`;
                }).join(" ")}
                fill="none"
                strokeWidth={2.6}
                className="stroke-success"
              />
            </g>
          );
        })}
        {Array.from({ length: 8 }, (_, i) => (
          <text key={i} x={X0 + (i + 0.5) * S} y={204} textAnchor="middle" className="fill-foreground font-mono text-[14px] font-bold">
            {i}
          </text>
        ))}
      </svg>
    </FigFrame>
  );
}

/** Where the named registers sit while the CPU carries out one instruction. */
export function CpuRegisters() {
  const steps = [
    { r: "PC", t: "পরের নির্দেশ কোন ঠিকানায় আছে, PC তা জানে" },
    { r: "MAR", t: "ঠিকানাটি MAR-এ যায়, মেমোরি সেই ঘর খোলে" },
    { r: "MBR", t: "মেমোরি থেকে নির্দেশ এসে MBR-এ (বাফার) জমা হয়" },
    { r: "IR", t: "চলতি নির্দেশটি IR-এ রেখে বোঝা (ডিকোড) হয়" },
    { r: "ACC", t: "ALU কাজ করে ফলাফল অ্যাকিউমুলেটরে (ACC) রাখে" },
  ];
  const [k, setK] = useState(0);
  const at: Record<string, [number, number]> = { PC: [24, 40], IR: [24, 96], ACC: [24, 152], MAR: [126, 40], MBR: [126, 96] };
  return (
    <FigFrame caption={`ধাপ ${"১২৩৪৫"[k]}: ${steps[k].t}`}>
      <svg viewBox="0 0 360 212" className={svg} role="img" aria-label="CPU-এর রেজিস্টার">
        <rect x={8} y={8} width={214} height={194} rx={18} className={box} strokeWidth={2} />
        <text x={115} y={28} textAnchor="middle" className={t13}>
          CPU
        </text>
        <rect x={270} y={8} width={82} height={194} rx={18} className={box} strokeWidth={2} />
        <text x={311} y={28} textAnchor="middle" className={t13}>
          মেমোরি
        </text>
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={282} y={40 + i * 30} width={58} height={24} rx={6} className={i === 1 && (k === 1 || k === 2) ? "fill-warning" : "fill-muted"} />
        ))}
        <path d="M 210 60 H 270" strokeWidth={3} className={wire(k === 1)} fill="none" />
        <path d="M 270 116 H 210" strokeWidth={3} className={wire(k === 2)} fill="none" />
        <path d="M 108 60 H 126" strokeWidth={3} className={wire(k === 1)} fill="none" />
        <path d="M 126 116 H 108" strokeWidth={3} className={wire(k === 3)} fill="none" />
        {Object.entries(at).map(([r, [x, y]]) => {
          const on = steps[k].r === r;
          return (
            <g key={r}>
              <rect x={x} y={y} width={84} height={40} rx={11} strokeWidth={1.8} className={cn("transition-colors", on ? "fill-foreground" : "fill-muted")} />
              <text x={x + 42} y={y + 26} textAnchor="middle" className={cn("font-mono text-[15px] font-bold", on ? "fill-background" : "fill-foreground")}>
                {r}
              </text>
            </g>
          );
        })}
        <path d="M 130 152 H 146 L 154 164 L 162 152 H 206 L 190 192 H 146 Z" className={cn("stroke-foreground/50", k === 4 ? "fill-success/30" : "fill-card")} strokeWidth={1.8} />
        <text x={172} y={180} textAnchor="middle" className={t13}>
          ALU
        </text>
        <path d="M 140 172 H 108" strokeWidth={3} className={wire(k === 4)} fill="none" />
      </svg>
      <Controls>
        <button type="button" className={soft} onClick={() => setK((k + 4) % 5)}>
          আগের ধাপ
        </button>
        <button type="button" className={primary} onClick={() => setK((k + 1) % 5)}>
          পরের ধাপ
        </button>
      </Controls>
    </FigFrame>
  );
}

/** Text → encoder → bits → decoder → screen. */
export function CodePath() {
  const S = [
    { t: "কী চাপা", v: "A" },
    { t: "এনকোডার", v: "01000001", d: true },
    { t: "কম্পিউটার", v: "0 ও 1" },
    { t: "ডিকোডার", v: "01000001", d: true },
    { t: "পর্দা", v: "A" },
  ];
  return (
    <FigFrame caption="মানুষের ভাষা → এনকোডার → কম্পিউটারের ভাষা → ডিকোডার → মানুষের ভাষা">
      <svg viewBox="0 0 360 292" className={svg} role="img" aria-label="এনকোডার ও ডিকোডারের পথ">
        <line x1={180} x2={180} y1={24} y2={270} className="stroke-success" strokeWidth={3} strokeDasharray="7 7">
          <animate attributeName="stroke-dashoffset" from="14" to="0" dur="0.9s" repeatCount="indefinite" />
        </line>
        {S.map((s, i) => (
          <g key={i}>
            <rect x={60} y={6 + i * 58} width={240} height={44} rx={14} className={s.d ? "fill-foreground" : box} strokeWidth={1.6} />
            <text x={78} y={33 + i * 58} className={s.d ? "fill-background text-[13px] font-bold" : t13}>
              {s.t}
            </text>
            <text x={284} y={34 + i * 58} textAnchor="end" className={cn("font-mono text-[15px] font-bold", s.d ? "fill-background" : "fill-foreground")}>
              {s.v}
            </text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

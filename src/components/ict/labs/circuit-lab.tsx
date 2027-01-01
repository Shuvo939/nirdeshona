"use client";

import { Copy, Pause, Play, Plus, Trash2 } from "@/components/icons";
import { useContext, useEffect, useMemo, useRef, useState } from "react";

import { MathTex } from "@/components/content/math";
import { useConfirm } from "@/components/ui/confirm";
import { canWire, circuitExpr, evaluate, GATES, mintermsOf, pinsOf, truthTable, type Circuit, type GateKind, type Node, type Wire } from "@/lib/ict/logic";
import type { Locale } from "@/lib/i18n/config";
import { CIRCUIT_DEFS, labCircuit } from "@/lib/ict/circuits";
import { booleanTex } from "@/lib/ict/tex";
import { cn } from "@/lib/utils";

import { Bench, BenchPlain, label, Seg, useBench, type Experiment } from "@/components/course-kit/bench";
import { GateShape } from "./gate-shape";
import { chip, field, TruthTable } from "./shared";

const W = 640;
const H = 380;
const GW = 70;
const GH = 50;

const inN = (id: string, label: string, x: number, y: number): Node => ({ id, type: "in", label, x, y });
const outN = (id: string, label: string, x: number, y: number): Node => ({ id, type: "out", label, x, y });
const g = (id: string, gate: GateKind, x: number, y: number): Node => ({ id, type: "gate", gate, x, y });
const w = (from: string, to: string, pin = 0): Wire => ({ from, to, pin });

export const CIRCUITS: Record<string, { label: string; c: Circuit }> = {
  blank: { label: "খালি", c: { nodes: [inN("a", "A", 30, 120), inN("b", "B", 30, 240), outN("y", "Y", 590, 180)], wires: [] } },
  "half-adder": {
    label: "হাফ অ্যাডার",
    c: { nodes: [inN("a", "A", 30, 110), inN("b", "B", 30, 250), g("x", "XOR", 260, 90), g("n", "AND", 260, 240), outN("s", "S", 590, 115), outN("c", "C", 590, 265)], wires: [w("a", "x", 0), w("b", "x", 1), w("a", "n", 0), w("b", "n", 1), w("x", "s"), w("n", "c")] },
  },
  "full-adder": {
    label: "ফুল অ্যাডার",
    c: {
      nodes: [inN("a", "A", 20, 60), inN("b", "B", 20, 160), inN("ci", "Cin", 20, 290), g("x1", "XOR", 150, 70), g("x2", "XOR", 330, 120), g("n1", "AND", 150, 200), g("n2", "AND", 330, 250), g("o", "OR", 470, 230), outN("s", "S", 600, 145), outN("co", "Cout", 600, 255)],
      wires: [w("a", "x1", 0), w("b", "x1", 1), w("x1", "x2", 0), w("ci", "x2", 1), w("a", "n1", 0), w("b", "n1", 1), w("x1", "n2", 0), w("ci", "n2", 1), w("n1", "o", 0), w("n2", "o", 1), w("x2", "s"), w("o", "co")],
    },
  },
  "nand-or": {
    label: "NAND দিয়ে OR",
    c: { nodes: [inN("a", "A", 30, 100), inN("b", "B", 30, 260), g("na", "NAND", 200, 80), g("nb", "NAND", 200, 240), g("n", "NAND", 400, 160), outN("y", "Y", 590, 185)], wires: [w("a", "na", 0), w("a", "na", 1), w("b", "nb", 0), w("b", "nb", 1), w("na", "n", 0), w("nb", "n", 1), w("n", "y")] },
  },
  "decoder-2to4": {
    label: "২ থেকে ৪ ডিকোডার",
    c: {
      nodes: [inN("a", "A", 20, 90), inN("b", "B", 20, 270), g("na", "NOT", 120, 30), g("nb", "NOT", 120, 300), g("d0", "AND", 330, 10), g("d1", "AND", 330, 105), g("d2", "AND", 330, 200), g("d3", "AND", 330, 295), outN("y0", "D0", 590, 35), outN("y1", "D1", 590, 130), outN("y2", "D2", 590, 225), outN("y3", "D3", 590, 320)],
      wires: [w("a", "na"), w("b", "nb"), w("na", "d0", 0), w("nb", "d0", 1), w("na", "d1", 0), w("b", "d1", 1), w("a", "d2", 0), w("nb", "d2", 1), w("a", "d3", 0), w("b", "d3", 1), w("d0", "y0"), w("d1", "y1"), w("d2", "y2"), w("d3", "y3")],
    },
  },
  majority: {
    label: "মেজরিটি (৩ ইনপুট)",
    c: { nodes: [inN("a", "A", 20, 60), inN("b", "B", 20, 180), inN("c", "C", 20, 300), outN("y", "Y", 590, 180)], wires: [] },
  },
};

/** Where wires attach. */
function outPort(n: Node) {
  if (n.type === "in") return { x: n.x + 44, y: n.y + 20 };
  return { x: n.x + GW, y: n.y + GH / 2 };
}
function inPort(n: Node, pin: number) {
  if (n.type === "out") return { x: n.x, y: n.y + 20 };
  const k = pinsOf(n);
  return { x: n.x, y: k === 1 ? n.y + GH / 2 : n.y + (pin === 0 ? GH * 0.28 : GH * 0.72) };
}

type S = { c: Circuit; vals: Record<string, boolean>; goal: string };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "হাফ অ্যাডার", ask: "**সব ইনপুট নিজে চালাও** চাপো। S আর C কখন ১ হয়? 1 + 1-এ কী দেখায়?", see: "1 + 1 = 10 (দুই), তাই S = 0 আর C = 1। যোগফল দেয় XOR, হাতে থাকা অঙ্ক দেয় AND।", set: { c: CIRCUITS["half-adder"].c, vals: {}, goal: "A'B + AB'" } },
  { title: "শুধু NAND দিয়ে OR", ask: "দুই ইনপুট, লক্ষ্য A + B। শুধু NAND গেট বসিয়ে বানাও। লক্ষ্য মিলে গেলে ল্যাব জানাবে।", see: "তিনটি NAND লাগে: প্রথমটিতে A দুই পিনেই (A'), দ্বিতীয়টিতে B দুই পিনেই (B'), তৃতীয়টিতে এই দুটি। (A'·B')' = A + B।", set: { c: CIRCUITS.blank.c, vals: {}, goal: "A + B" } },
  { title: "ভোটের যন্ত্র", ask: "তিন বিচারক, অন্তত দুজন হ্যাঁ বললে বাতি জ্বলবে। সার্কিটটি বানাও।", see: "Y = AB + BC + CA, মানে ৩টি AND আর ২টি OR। কম গেটে Y = AB + C(A+B), ৪টি গেটেই হয়।", set: { c: CIRCUITS.majority.c, vals: {}, goal: "AB + BC + CA" } },
  { title: "তার খুললে কী হয়", ask: "ফুল অ্যাডার। যেকোনো একটি গেটের বাঁয়ের পিনে ট্যাপ করে তার খোলো, সারণিতে কোন সারিগুলো বদলাল দেখো।", see: "খোলা পিন ০ ধরে, তাই সেই পথের উপর নির্ভরশীল সারিগুলো ভুল হয়। আসল সার্কিটে নষ্ট অংশ এভাবেই সারণি মিলিয়ে ধরা হয়।", set: { c: CIRCUITS["full-adder"].c, vals: {}, goal: "" } },
];

/**
 * Digital Circuit Lab: add gates, inputs and outputs, wire an output to an input pin (tap the
 * output dot, then the input dot), tap an input to switch it. Live values, the expression and the
 * truth table follow every change; a goal expression is checked row by row; loops are refused.
 */
export function CircuitLab({ preset = "blank", locale = "bn", value, onChange }: { preset?: string; locale?: Locale; /** A circuit drawn before, to go on with. */ value?: Circuit; onChange?: (c: Circuit) => void }) {
  const plain = useContext(BenchPlain);
  const start = useMemo(() => CIRCUITS[preset] ?? (CIRCUIT_DEFS[preset] ? { label: CIRCUIT_DEFS[preset].title, c: labCircuit(CIRCUIT_DEFS[preset]) } : CIRCUITS.blank), [preset]);
  const bench = useBench<S>({ c: value ?? start.c, vals: {}, goal: "" });
  const { c, vals, goal } = bench.s;
  const set = bench.set;
  const [from, setFrom] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [confirm, dialog] = useConfirm(locale);
  const [auto, setAuto] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; x: number; y: number; moved: boolean } | null>(null);
  /** The last press was a drag, so its click must not switch the input. */
  const moved = useRef(false);
  const seq = useRef(0);

  const values = useMemo(() => evaluate(c, vals), [c, vals]);
  const table = useMemo(() => (c.nodes.filter((n) => n.type === "in").length <= 4 ? truthTable(c) : null), [c]);
  const ins = useMemo(() => c.nodes.filter((n) => n.type === "in"), [c]);
  const outs = c.nodes.flatMap((n) => (n.type === "out" ? [{ id: n.id, label: n.label, expr: circuitExpr(c, n.id) }] : []));
  const liveRow = ins.reduce((m, n) => m * 2 + Number(!!vals[n.id]), 0);
  const put = (row: number) => set({ vals: Object.fromEntries(ins.map((n, i) => [n.id, !!((row >> (ins.length - 1 - i)) & 1)])) });
  const change = (next: Circuit) => set({ c: next });
  const tell = useRef(onChange);
  const told = useRef(c);
  useEffect(() => {
    tell.current = onChange;
  });
  useEffect(() => {
    if (told.current === c) return;
    told.current = c;
    tell.current?.(c);
  }, [c]);

  // Goes through every input combination by itself; stops when the circuit is touched or the lab closed.
  const putRef = useRef(put);
  useEffect(() => {
    putRef.current = put;
  });
  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => putRef.current((liveRow + 1) % 2 ** ins.length), 900);
    return () => clearTimeout(id);
  }, [auto, liveRow, ins.length]);

  // The goal expression against the first output, over inputs with the same letters.
  const check = useMemo(() => {
    if (!goal.trim() || !table || !table.outputs.length) return null;
    try {
      const { vars, minterms } = mintermsOf(goal);
      const missing = vars.filter((v) => !table.inputs.includes(v));
      if (missing.length) return { error: `লক্ষ্যে ${missing.join(", ")} আছে, সার্কিটে এই নামের ইনপুট নেই।` };
      const bad = table.rows.flatMap((r, i) => (minterms.includes(vars.reduce((m, v) => m * 2 + Number(r.inputs[table.inputs.indexOf(v)]), 0)) !== r.outputs[0] ? [i] : []));
      return { bad };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  }, [goal, table]);
  const point = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  // Saved circuits come back with their own ids, so a new one looks for a free name.
  const fresh = (kind: string) => {
    do seq.current += 1;
    while (c.nodes.some((n) => n.id === `${kind.toLowerCase()}_${seq.current}`));
    return `${kind.toLowerCase()}_${seq.current}`;
  };
  const add = (kind: "in" | "out" | GateKind) => {
    const id = fresh(kind);
    const nIn = ins.length;
    const nOut = outs.length;
    if (c.nodes.length >= 40) return setMsg("ল্যাবে ৪০টির বেশি অংশ রাখা যায় না।");
    const node: Node =
      kind === "in" ? inN(id, [..."ABCDEFGH"].find((x) => !ins.some((n) => n.type === "in" && n.label === x)) ?? `I${nIn}`, 20, 30 + ((nIn * 70) % 320)) : kind === "out" ? outN(id, `Y${nOut || ""}`, 590, 30 + ((nOut * 80) % 320)) : g(id, kind, 200 + ((seq.current * 53) % 180), 30 + ((seq.current * 97) % 280));
    change({ ...c, nodes: [...c.nodes, node] });
    setSel(id);
  };
  const tapOut = (id: string) => {
    setFrom((f) => (f === id ? null : id));
    setMsg("এবার যে গেটে জুড়বে তার বাঁয়ের বিন্দুতে ট্যাপ করো");
  };
  const tapIn = (id: string, pin: number) => {
    if (!from) {
      // Tapping a connected input pin removes that wire.
      const existing = c.wires.find((x) => x.to === id && x.pin === pin);
      if (existing) change({ ...c, wires: c.wires.filter((x) => x !== existing) });
      return;
    }
    const wire = { from, to: id, pin };
    if (canWire(c, wire)) {
      change({ ...c, wires: [...c.wires, wire] });
      setMsg("");
    } else setMsg("এই সংযোগ হয় না — পিনে আগেই তার আছে, বা এতে লুপ তৈরি হয়।");
    setFrom(null);
  };
  const remove = async () => {
    if (!sel) return;
    const n = c.nodes.find((x) => x.id === sel);
    if (!n || !(await confirm({ title: "এটি সরাবে?", text: "এর সঙ্গে যুক্ত তারগুলোও সরে যাবে। (পূর্বাবস্থা বোতামে ফেরানো যাবে)", mode: "trash", confirmLabel: "সরাও", icon: <Trash2 /> }))) return;
    change({ nodes: c.nodes.filter((x) => x.id !== sel), wires: c.wires.filter((x) => x.from !== sel && x.to !== sel) });
    setSel(null);
  };
  const twin = () => {
    const n = c.nodes.find((x) => x.id === sel);
    if (!n || n.type !== "gate") return;
    const id = fresh(n.gate);
    change({ ...c, nodes: [...c.nodes, { ...n, id, x: Math.min(W - 80, n.x + 24), y: Math.min(H - 60, n.y + 60) }] });
    setSel(id);
  };
  const picked = c.nodes.find((n) => n.id === sel);

  return (
    <Bench lab="circuit" bench={bench} experiments={EXPERIMENTS} reading={[...ins.map((n) => [n.type === "in" ? n.label : "", Number(!!vals[n.id])] as [string, number]), ...outs.map((o) => [o.label, Number(!!values[o.id])] as [string, number]), ["গেট", c.nodes.filter((n) => n.type === "gate").length]]}>
      {dialog}
      {!plain && <div className="mb-3">
        <Seg title="তৈরি সার্কিট" value="" options={Object.entries(CIRCUITS).map(([k, x]) => [k, x.label] as const)} onChange={(k) => (setSel(null), setFrom(null), set({ c: CIRCUITS[k].c, vals: {} }))} />
      </div>}
      <div className="flex flex-wrap items-center gap-1.5">
        {GATES.map((k) => (
          <button key={k} type="button" onClick={() => add(k)} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1.5 font-mono text-xs font-bold hover:bg-muted/70">
            <Plus className="size-3" />
            {k}
          </button>
        ))}
        <button type="button" onClick={() => add("in")} className={chip(false)}>
          + ইনপুট
        </button>
        <button type="button" onClick={() => add("out")} className={chip(false)}>
          + আউটপুট
        </button>
        <span className="ml-auto flex gap-1">
          <button type="button" onClick={twin} disabled={picked?.type !== "gate"} aria-label="আরেকটি বানাও" title="আরেকটি বানাও" className="grid size-9 place-items-center rounded-full hover:bg-muted disabled:opacity-30">
            <Copy className="size-4" />
          </button>
          <button type="button" onClick={remove} disabled={!sel} aria-label="নির্বাচিতটি সরাও" title="নির্বাচিতটি সরাও" className="grid size-9 place-items-center rounded-full hover:bg-muted disabled:opacity-30">
            <Trash2 className="size-4" />
          </button>
        </span>
      </div>
      <p className="mt-2 min-h-5 text-xs text-muted-foreground">{msg || "ইনপুটে ট্যাপ করে ০/১ বদলাও · ডানের বিন্দু থেকে বাঁয়ের বিন্দুতে ট্যাপ করে তার জোড়ো · টেনে সরাও · জোড়া পিনে ট্যাপ করলে তার খুলে যায়"}</p>
      <div className="nd-scroll-thin -mx-1 overflow-x-auto">
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          className="mt-1 aspect-[64/38] w-full min-w-[560px] select-none rounded-2xl bg-[radial-gradient(circle,var(--border)_1px,transparent_1px)] [background-size:20px_20px]"
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const p = point(e);
            // A finger is never quite still: a few units of travel are still a tap.
            if (!d.moved && Math.hypot(p.x - d.dx - d.x, p.y - d.dy - d.y) < 5) return;
            d.moved = moved.current = true;
            change({ ...c, nodes: c.nodes.map((n) => (n.id === d.id ? { ...n, x: Math.max(0, Math.min(W - 60, p.x - d.dx)), y: Math.max(0, Math.min(H - 50, p.y - d.dy)) } : n)) });
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerLeave={() => (drag.current = null)}
          role="img"
          aria-label="সার্কিট"
        >
          {c.wires.map((x, i) => {
            const a = c.nodes.find((n) => n.id === x.from);
            const b = c.nodes.find((n) => n.id === x.to);
            if (!a || !b) return null;
            const p = outPort(a);
            const q = inPort(b, x.pin);
            const mx = (p.x + q.x) / 2;
            return <path key={i} d={`M${p.x},${p.y} C${mx},${p.y} ${mx},${q.y} ${q.x},${q.y}`} fill="none" strokeWidth={3} className={values[x.from] ? "stroke-success" : "stroke-muted-foreground/60"} />;
          })}
          {c.nodes.map((n) => {
            const on = values[n.id];
            const down = (e: React.PointerEvent) => {
              const p = point(e);
              drag.current = { id: n.id, dx: p.x - n.x, dy: p.y - n.y, x: n.x, y: n.y, moved: false };
              moved.current = false;
              setSel(n.id);
            };
            return (
              // The canvas scrolls under a finger; only the parts themselves are dragged.
              <g key={n.id} className="touch-none">
                {n.type === "in" && (
                  <g
                    onPointerDown={down}
                    onClick={() => {
                      if (moved.current) return;
                      set({ vals: { ...vals, [n.id]: !vals[n.id] } });
                    }}
                    className="cursor-pointer"
                  >
                    <rect x={n.x} y={n.y} width={44} height={40} rx={10} className={cn(on ? "fill-success" : "fill-muted", sel === n.id ? "stroke-primary" : "stroke-transparent")} strokeWidth={2} />
                    <text x={n.x + 22} y={n.y + 26} textAnchor="middle" className={cn("font-mono text-[15px] font-bold", on ? "fill-white" : "fill-foreground")}>
                      {on ? 1 : 0}
                    </text>
                    <text x={n.x + 22} y={n.y - 5} textAnchor="middle" className="fill-muted-foreground font-mono text-[12px] font-bold">
                      {n.label}
                    </text>
                  </g>
                )}
                {n.type === "out" && (
                  <g onPointerDown={down} className="cursor-grab">
                    <circle cx={n.x + 22} cy={n.y + 20} r={20} className={cn(on ? "fill-success" : "fill-muted", sel === n.id ? "stroke-primary" : "stroke-border")} strokeWidth={2} />
                    <text x={n.x + 22} y={n.y + 26} textAnchor="middle" className={cn("font-mono text-[15px] font-bold", on ? "fill-white" : "fill-foreground")}>
                      {on ? 1 : 0}
                    </text>
                    <text x={n.x + 22} y={n.y - 5} textAnchor="middle" className="fill-muted-foreground font-mono text-[12px] font-bold">
                      {n.label}
                    </text>
                  </g>
                )}
                {n.type === "gate" && (
                  <g onPointerDown={down} className="cursor-grab">
                    <GateShape kind={n.gate} x={n.x + 8} y={n.y} w={GW - 8} h={GH} on={on} selected={sel === n.id} />
                    {Array.from({ length: pinsOf(n) }, (_, pin) => {
                      const p = inPort(n, pin);
                      return <line key={pin} x1={p.x} y1={p.y} x2={p.x + 10} y2={p.y} className="stroke-foreground" strokeWidth={2.5} />;
                    })}
                  </g>
                )}
                {n.type !== "out" &&
                  (() => {
                    const p = outPort(n);
                    return (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={9}
                        onClick={(e) => (e.stopPropagation(), tapOut(n.id))}
                        className={cn("cursor-crosshair stroke-2", from === n.id ? "fill-primary stroke-primary" : "fill-card stroke-foreground")}
                      >
                        <title>আউটপুট</title>
                      </circle>
                    );
                  })()}
                {n.type !== "in" &&
                  Array.from({ length: pinsOf(n) }, (_, pin) => {
                    const p = inPort(n, pin);
                    const wired = c.wires.some((x) => x.to === n.id && x.pin === pin);
                    return (
                      <circle key={pin} cx={p.x} cy={p.y} r={8} onClick={(e) => (e.stopPropagation(), tapIn(n.id, pin))} className={cn("cursor-crosshair stroke-2", from ? "fill-warning stroke-warning" : wired ? "fill-foreground stroke-foreground" : "fill-card stroke-foreground")}>
                        <title>ইনপুট পিন</title>
                      </circle>
                    );
                  })}
              </g>
            );
          })}
        </svg>
      </div>
      {(picked?.type === "in" || picked?.type === "out") && (
        <label className="mt-2 flex items-center gap-2 text-sm">
          বাছাই করা {picked.type === "in" ? "ইনপুটের" : "আউটপুটের"} নাম
          <input value={picked.label} maxLength={4} onChange={(e) => change({ ...c, nodes: c.nodes.map((n) => (n.id === picked.id ? { ...n, label: e.target.value } : n)) })} className="h-9 w-20 rounded-xl border border-border bg-card px-2 font-mono font-bold outline-none" />
        </label>
      )}
      {outs.some((o) => o.expr) && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {outs.map((o) => (
            <li key={o.id} className="nd-scroll-thin overflow-x-auto rounded-2xl bg-muted/60 px-3 py-2">
              {o.expr ? <MathTex tex={`${o.label || "Y"} = ${booleanTex(o.expr)}`} /> : <span className="text-sm text-muted-foreground">{o.label}: সব পিনে তার জোড়া হয়নি</span>}
            </li>
          ))}
        </ul>
      )}
      <label className="mt-3 block">
        <span className={label}>লক্ষ্য: যে রাশিটি বানাতে চাও (প্রথম আউটপুটের সঙ্গে মেলানো হবে)</span>
        <input value={goal} onChange={(e) => set({ goal: e.target.value })} placeholder="AB + C'" spellCheck={false} className={cn(field, "font-mono")} />
      </label>
      {check && <p role="status" className={cn("mt-2 rounded-xl px-3 py-2 text-sm font-semibold", check.error ? "bg-warning-soft" : check.bad!.length ? "bg-danger-soft" : "bg-success-soft")}>{check.error ?? (check.bad!.length ? `এখনো মেলেনি, ${check.bad!.length}টি সারিতে আউটপুট আলাদা (নিচে লাল)।` : "লক্ষ্য মিলে গেছে, সব সারিতে আউটপুট ঠিক।")}</p>}
      {table && table.outputs.length > 0 && (
        <div className="mt-4">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-muted-foreground">সত্যক সারণি। সারিতে ট্যাপ করলে ইনপুট সেভাবে বসবে</p>
            <button type="button" onClick={() => setAuto((x) => !x)} className={cn(chip(auto), "inline-flex items-center gap-1.5")}>
              {auto ? <Pause className="size-4" /> : <Play className="size-4" />} {auto ? "থামাও" : "সব ইনপুট নিজে চালাও"}
            </button>
          </div>
          <TruthTable head={[...table.inputs, ...table.outputs]} rows={table.rows.map((r) => [...r.inputs.map(Number), ...r.outputs.map(Number)])} highlight={liveRow} bad={check?.bad} onRow={put} />
        </div>
      )}
    </Bench>
  );
}

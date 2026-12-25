"use client";

import { Monitor, Send } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";

import { MathTex } from "@/components/content/math";
import { build, linksNeeded, reachablePairs, TOPOLOGIES, TOPOLOGY_INFO, type Topology } from "@/lib/ict/net";
import { cn } from "@/lib/utils";

import { chip, chipRow, LabFrame, useLabUse } from "./shared";

const W = 560;
const H = 340;

/** Where each node sits for a topology (PCs, the switch/root, the bus backbone taps). */
function layout(t: Topology, nodes: string[]): Record<string, { x: number; y: number }> {
  const pcs = nodes.filter((x) => x.startsWith("PC"));
  const n = pcs.length;
  const pos: Record<string, { x: number; y: number }> = {};
  const ring = (r: number, cx = W / 2, cy = H / 2) => pcs.forEach((p, i) => (pos[p] = { x: cx + r * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), y: cy + r * Math.sin((2 * Math.PI * i) / n - Math.PI / 2) }));
  if (t === "bus") {
    pcs.forEach((p, i) => {
      const x = 50 + (i * (W - 100)) / Math.max(1, n - 1);
      pos[p] = { x, y: i % 2 ? 260 : 80 };
      pos[`B${i + 1}`] = { x, y: H / 2 };
    });
  } else if (t === "star") {
    pos.SW = { x: W / 2, y: H / 2 };
    ring(130);
  } else if (t === "ring" || t === "mesh") ring(135);
  else {
    pos.ROOT = { x: W / 2, y: 45 };
    pos.S1 = { x: W * 0.28, y: 150 };
    pos.S2 = { x: W * 0.72, y: 150 };
    const half = Math.ceil(n / 2);
    pcs.forEach((p, i) => {
      const left = i < half;
      const k = left ? i : i - half;
      const cnt = left ? half : n - half;
      const base = left ? W * 0.28 : W * 0.72;
      pos[p] = { x: base + (k - (cnt - 1) / 2) * 70, y: 275 };
    });
  }
  return pos;
}

/** Shortest path between two PCs over the working links (none if they can't reach). */
function path(links: [string, string][], from: string, to: string): string[] | null {
  const adj = new Map<string, string[]>();
  for (const [a, b] of links) {
    adj.set(a, [...(adj.get(a) ?? []), b]);
    adj.set(b, [...(adj.get(b) ?? []), a]);
  }
  const prev = new Map<string, string>([[from, ""]]);
  const q = [from];
  while (q.length) {
    const x = q.shift()!;
    if (x === to) break;
    for (const y of adj.get(x) ?? []) if (!prev.has(y)) prev.set(y, x), q.push(y);
  }
  if (!prev.has(to)) return null;
  const out = [to];
  while (out[0] !== from) out.unshift(prev.get(out[0])!);
  return out;
}

/** Networking Lab: build a topology, break links or devices, and send a packet across what's left. */
export function NetworkLab({ topology: t0 = "star", n: n0 = 5 }: { topology?: Topology; n?: number }) {
  const [t, setT] = useState<Topology>(t0);
  const [n, setN] = useState(n0);
  const [cutLinks, setCutLinks] = useState<number[]>([]);
  const [cutNodes, setCutNodes] = useState<string[]>([]);
  const [src, setSrc] = useState("PC1");
  const [dst, setDst] = useState("PC3");
  const [packet, setPacket] = useState<{ route: string[]; k: number } | null>(null);
  const [note, setNote] = useState("");
  const mark = useLabUse();
  const g = useMemo(() => build(t, n), [t, n]);
  const pos = useMemo(() => layout(t, g.nodes), [t, g.nodes]);
  const reach = reachablePairs(g, { links: cutLinks, nodes: cutNodes });
  const pcs = g.nodes.filter((x) => x.startsWith("PC"));
  const busDown = t === "bus" && reach.ok === 0 && (cutLinks.length > 0 || cutNodes.some((x) => x.startsWith("B")));

  const reset = (next: Partial<{ t: Topology; n: number }>) => {
    mark();
    if (next.t) setT(next.t);
    if (next.n) setN(next.n);
    setCutLinks([]);
    setCutNodes([]);
    setPacket(null);
    setNote("");
    if ((next.n ?? n) < 3 || dst === `PC${(next.n ?? n) + 1}`) setDst("PC2");
  };

  const send = () => {
    mark();
    const working = g.links.filter((_, i) => !cutLinks.includes(i)).filter(([a, b]) => !cutNodes.includes(a) && !cutNodes.includes(b));
    const route = busDown || cutNodes.includes(src) || cutNodes.includes(dst) ? null : path(working, src, dst);
    if (!route) {
      setPacket(null);
      setNote(`${src} থেকে ${dst}-এ প্যাকেট পৌঁছাতে পারল না — কোনো সচল পথ নেই।`);
      return;
    }
    setNote(`পথ: ${route.filter((x) => !x.startsWith("B")).join(" → ")}${t === "bus" ? " (বাসে সংকেত পুরো ব্যাকবোনে ছড়ায়, প্রাপক নিজের ঠিকানা দেখে গ্রহণ করে)" : ""}`);
    setPacket({ route, k: 0 });
  };
  useEffect(() => {
    if (!packet || packet.k >= packet.route.length - 1) return;
    const id = setTimeout(() => setPacket((p) => (p ? { ...p, k: p.k + 1 } : p)), 450);
    return () => clearTimeout(id);
  }, [packet]);
  const at = packet ? pos[packet.route[packet.k]] : null;

  return (
    <LabFrame>
      <div className={chipRow}>
        {TOPOLOGIES.map((k) => (
          <button key={k} type="button" onClick={() => reset({ t: k })} className={chip(k === t)}>
            {TOPOLOGY_INFO[k].bn.replace(" টপোলজি", "")}
          </button>
        ))}
        <label className="ml-auto inline-flex items-center gap-2 text-sm">
          কম্পিউটার
          <input type="range" min={3} max={8} value={n} onChange={(e) => reset({ n: Number(e.target.value) })} className="w-24" aria-label="কম্পিউটারের সংখ্যা" />
          <b className="w-4 font-mono">{n}</b>
        </label>
      </div>
      <div className="nd-scroll-thin -mx-1 mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="aspect-[56/34] w-full min-w-[480px] rounded-2xl bg-muted/40" role="img" aria-label={TOPOLOGY_INFO[t].bn}>
          {g.links.map(([a, b], i) => {
            const p = pos[a];
            const q = pos[b];
            const dead = cutLinks.includes(i) || cutNodes.includes(a) || cutNodes.includes(b);
            const backbone = a.startsWith("B") && b.startsWith("B");
            return (
              <g key={i} onClick={() => (mark(), setCutLinks((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i])), setPacket(null))} className="cursor-pointer">
                <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth={16} className="stroke-transparent" />
                <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth={backbone ? 6 : 3} strokeDasharray={dead ? "6 6" : undefined} className={dead ? "stroke-danger" : backbone ? "stroke-foreground" : "stroke-muted-foreground"} />
              </g>
            );
          })}
          {g.nodes
            .filter((x) => !x.startsWith("B"))
            .map((id) => {
              const p = pos[id];
              const dead = cutNodes.includes(id);
              const pc = id.startsWith("PC");
              return (
                <g key={id} transform={`translate(${p.x},${p.y})`} onClick={() => (mark(), setCutNodes((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id])), setPacket(null))} className="cursor-pointer">
                  {pc ? <rect x={-22} y={-17} width={44} height={34} rx={8} className={dead ? "fill-danger-soft stroke-danger" : "fill-card stroke-foreground"} strokeWidth={2} /> : <rect x={-30} y={-14} width={60} height={28} rx={14} className={dead ? "fill-danger-soft stroke-danger" : "fill-foreground stroke-foreground"} strokeWidth={2} />}
                  <text y={pc ? 5 : 4} textAnchor="middle" className={cn("font-mono text-[11px] font-bold", !pc && !dead ? "fill-background" : "fill-foreground")}>
                    {id === "SW" ? "Switch" : id === "ROOT" ? "Root" : id}
                  </text>
                </g>
              );
            })}
          {at && <circle cx={at.x} cy={at.y} r={8} className="fill-warning stroke-white transition-all duration-300" strokeWidth={2} />}
        </svg>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">কোনো তার বা যন্ত্রে ট্যাপ করলে সেটি নষ্ট (লাল) হবে; আবার ট্যাপ করলে ঠিক হবে।</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className={cn("rounded-2xl p-3", reach.ok === reach.total ? "bg-success-soft" : reach.ok === 0 ? "bg-danger-soft" : "bg-warning-soft")}>
          <span className="block text-xs font-semibold text-muted-foreground">যোগাযোগ করতে পারছে</span>
          <span className="font-mono text-lg font-bold">
            {reach.ok}/{reach.total} জোড়া
          </span>
          {busDown && <span className="block text-xs">ব্যাকবোন ভাঙায় পুরো বাস নেটওয়ার্ক অচল</span>}
        </div>
        <div className="rounded-2xl bg-muted/60 p-3">
          <span className="block text-xs font-semibold text-muted-foreground">সংযোগ (তার) লাগে</span>
          <span className="font-mono text-lg font-bold">{t === "bus" ? `১টি ব্যাকবোন + ${n}টি সংযোগ` : linksNeeded(t, n)}</span>
          {t === "mesh" && <span className="block text-sm"><MathTex tex={`\\frac{n(n-1)}{2} = \\frac{${n} \\times ${n - 1}}{2}`} /></span>}
        </div>
        <div className="flex flex-wrap items-end gap-1.5 rounded-2xl bg-muted/60 p-3">
          <Monitor className="mb-2 size-4 text-muted-foreground" />
          <select value={src} onChange={(e) => setSrc(e.target.value)} className="h-9 rounded-xl border border-border bg-card px-2 text-sm" aria-label="প্রেরক">
            {pcs.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          →
          <select value={dst} onChange={(e) => setDst(e.target.value)} className="h-9 rounded-xl border border-border bg-card px-2 text-sm" aria-label="প্রাপক">
            {pcs.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <button type="button" onClick={send} disabled={src === dst} className="inline-flex h-9 items-center gap-1 rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-40">
            <Send className="size-3.5" /> প্যাকেট
          </button>
        </div>
      </div>
      {note && <p className="mt-2 rounded-xl bg-muted/50 px-3 py-2 text-sm">{note}</p>}
      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-2xl bg-success-soft/60 p-3">
          <p className="mb-1 font-bold">সুবিধা</p>
          <ul className="list-disc pl-4">
            {TOPOLOGY_INFO[t].pros.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-danger-soft/60 p-3">
          <p className="mb-1 font-bold">অসুবিধা</p>
          <ul className="list-disc pl-4">
            {TOPOLOGY_INFO[t].cons.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </div>
    </LabFrame>
  );
}

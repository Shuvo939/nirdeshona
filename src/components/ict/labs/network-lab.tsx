"use client";

import { Dices, Send, Wrench } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";

import { MathTex } from "@/components/content/math";
import { build, linkLoad, linksNeeded, reachablePairs, resilience, route, TOPOLOGIES, TOPOLOGY_INFO, type Topology } from "@/lib/ict/net";
import { cn } from "@/lib/utils";

import { Bench, label, Seg, Slider, Tile, useBench, type Experiment } from "@/components/course-kit/bench";
import { chip } from "./shared";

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
      pos[p] = { x: base + (k - (cnt - 1) / 2) * 62, y: 275 };
    });
  }
  return pos;
}

type S = { t: Topology; n: number; cutLinks: number[]; cutNodes: string[]; src: string; dst: string; hub: boolean; oneWay: boolean; load: boolean };
const CLEAN = { cutLinks: [], cutNodes: [] };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "কেন্দ্র নষ্ট হলে", ask: "স্টার নেটওয়ার্ক। আগে যেকোনো একটি PC-র তার কাটো, কতজন কথা বলতে পারছে দেখো। তার ঠিক করে এবার মাঝের সুইচটি নষ্ট করো।", see: "একটি তার কাটলে শুধু সেই PC বাদ পড়ে। কিন্তু সুইচ নষ্ট হলে সবাই বিচ্ছিন্ন, কারণ সব পথ সুইচের ভেতর দিয়ে যায়।", set: { t: "star", n: 6, hub: false, load: false, ...CLEAN } },
  { title: "হাব না সুইচ", ask: "PC1 থেকে PC3-তে পাঠাও, মাঝে **হাব**। কারা কারা প্যাকেট পেল? এবার **সুইচ** করে আবার পাঠাও।", see: "হাব সবাইকে পাঠায়, বাকিরা ফেলে দেয়। এতে লাইনে চাপ বাড়ে, গোপনীয়তাও কমে। সুইচ ঠিকানা দেখে শুধু PC3-কে দেয়।", set: { t: "star", n: 6, hub: true, load: false, src: "PC1", dst: "PC3", ...CLEAN } },
  { title: "একমুখী রিং", ask: "রিংয়ে ডেটা একদিকেই ঘুরছে। PC2 থেকে PC1-এ পাঠাও, কত ঘর ঘুরল? এবার একটি তার কাটো।", see: "পাশের PC-তে যেতেও প্রায় পুরো রিং ঘুরতে হয়। একটি তার কাটলে অনেক জোড়া আর পৌঁছাতে পারে না। দুইমুখী করলে অন্য দিক দিয়ে যেতে পারে।", set: { t: "ring", n: 6, oneWay: true, src: "PC2", dst: "PC1", load: false, ...CLEAN } },
  { title: "মেশের দাম", ask: "মেশে কম্পিউটার ৪ থেকে ৮ করো। তার কত থেকে কত হলো? এবার কয়েকটি তার কেটে দেখো নেটওয়ার্ক বন্ধ হয় কি না।", see: "তার ৬ থেকে ২৮, মানে কম্পিউটার দ্বিগুণ হলে তার প্রায় পাঁচ গুণ। বিনিময়ে অনেক তার কাটলেও অন্য পথে কথা চলে।", set: { t: "mesh", n: 4, load: false, ...CLEAN } },
  { title: "চাপ কোথায় বেশি", ask: "সবাই সবাইকে বার্তা পাঠালে কোন তারে বেশি ভিড়? ট্রি-তে মোটা তারগুলো দেখো, তারপর স্টার আর মেশ করো।", see: "ট্রি-তে রুটের দুই তার সবচেয়ে মোটা, কারণ এক শাখা থেকে অন্য শাখার সব বার্তা সেখান দিয়ে যায়। মেশে প্রতিটি তারে শুধু দুজনের বার্তা।", set: { t: "tree", n: 8, load: true, ...CLEAN } },
];

/** Networking Lab: build a topology, choose hub or switch and the ring's direction, break things, send a packet, see where traffic piles up and compare all five. */
export function NetworkLab({ topology: t0 = "star", n: n0 = 5 }: { topology?: Topology; n?: number }) {
  const bench = useBench<S>({ t: t0, n: n0, cutLinks: [], cutNodes: [], src: "PC1", dst: "PC3", hub: false, oneWay: false, load: false });
  const { t, n, cutLinks, cutNodes, src, dst, hub, oneWay, load } = bench.s;
  const [packet, setPacket] = useState<{ path: string[]; k: number; spread: string[] } | null>(null);
  const [note, setNote] = useState("");
  const [speed, setSpeed] = useState(500);
  const one = t === "ring" && oneWay;
  const g = useMemo(() => build(t, n), [t, n]);
  const pos = useMemo(() => layout(t, g.nodes), [t, g.nodes]);
  const reach = reachablePairs(g, { links: cutLinks, nodes: cutNodes }, one);
  const pcs = g.nodes.filter((x) => x.startsWith("PC"));
  const busDown = t === "bus" && reach.ok === 0 && (cutLinks.length > 0 || cutNodes.length > 0);
  const working = useMemo(() => g.links.filter((_, i) => !cutLinks.includes(i)).filter(([a, b]) => !cutNodes.includes(a) && !cutNodes.includes(b)), [g, cutLinks, cutNodes]);
  const traffic = useMemo(() => (load && !busDown ? linkLoad(working, pcs.filter((p) => !cutNodes.includes(p)), one) : {}), [load, busDown, working, pcs, cutNodes, one]);
  const peak = Math.max(1, ...Object.values(traffic));
  const table = useMemo(() => TOPOLOGIES.map((k) => ({ k, ...resilience(k, n, k === "ring" && oneWay) })), [n, oneWay]);

  // Any change to the network takes the packet off it.
  const set = (p: Partial<S>) => {
    setPacket(null);
    setNote("");
    bench.set(p);
  };
  const resize = (k: number) => {
    const keep = (x: string) => (Number(x.slice(2)) <= k ? x : "PC2");
    set({ n: k, ...CLEAN, src: "PC1", dst: keep(dst) });
  };
  const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

  const send = () => {
    const way = busDown || cutNodes.includes(src) || cutNodes.includes(dst) ? null : route(working, src, dst, one);
    if (!way) {
      setPacket(null);
      setNote(`${src} থেকে ${dst}-এ প্যাকেট পৌঁছাতে পারল না, কোনো সচল পথ নেই।`);
      return;
    }
    const all = t === "bus" || (t === "star" && hub);
    const spread = all ? pcs.filter((p) => p !== src && p !== dst && route(working, src, p)) : [];
    const seen = way.filter((x) => !x.startsWith("B"));
    setNote(
      `পথ: ${seen.map((x) => (x === "SW" ? (hub ? "হাব" : "সুইচ") : x === "ROOT" ? "রুট" : x)).join(" → ")}, মাঝে ${way.length - 1}টি সংযোগ। ${
        spread.length ? `${t === "bus" ? "বাসে সংকেত পুরো তারে ছড়ায়" : "হাব সব দিকে পাঠায়"}, তাই ${spread.join(", ")}-ও পেয়েছে, কিন্তু ঠিকানা না মেলায় ফেলে দিয়েছে।` : `শুধু ${dst} পেয়েছে।`
      }`,
    );
    setPacket({ path: way, k: 0, spread });
  };
  useEffect(() => {
    if (!packet || packet.k >= packet.path.length - 1) return;
    const id = setTimeout(() => setPacket((p) => (p ? { ...p, k: p.k + 1 } : p)), speed);
    return () => clearTimeout(id);
  }, [packet, speed]);
  const at = packet ? pos[packet.path[packet.k]] : null;
  const arrived = packet && packet.k === packet.path.length - 1;
  const breakOne = () => {
    const free = g.links.map((_, i) => i).filter((i) => !cutLinks.includes(i));
    if (free.length) set({ cutLinks: [...cutLinks, free[Math.floor(Math.random() * free.length)]] });
  };
  const pick = "h-10 min-w-0 rounded-xl border border-border bg-card px-2 text-sm font-semibold";

  return (
    <Bench lab="network" bench={{ ...bench, undo: () => (setPacket(null), bench.undo()), redo: () => (setPacket(null), bench.redo()), reset: () => (setPacket(null), setNote(""), bench.reset()) }} experiments={EXPERIMENTS} reading={[["টপোলজি", TOPOLOGY_INFO[t].bn.replace(" টপোলজি", "")], ["কম্পিউটার", n], ["তার", linksNeeded(t, n)], ["নষ্ট", cutLinks.length + cutNodes.length], ["যোগাযোগ", `${reach.ok}/${reach.total}`]]}>
      <div className="flex flex-col gap-3">
        <Seg title="টপোলজি" value={t} options={TOPOLOGIES.map((k) => [k, TOPOLOGY_INFO[k].bn.replace(" টপোলজি", "")] as const)} onChange={(k) => set({ t: k, ...CLEAN })} />
        <div className="grid items-end gap-x-5 gap-y-2 sm:grid-cols-3">
          <Slider title="কম্পিউটার" value={n} min={3} max={8} onChange={resize} />
          {t === "star" && <Seg title="মাঝের যন্ত্র" value={hub ? 1 : 0} options={[[0, "সুইচ"], [1, "হাব"]] as const} onChange={(x) => set({ hub: !!x })} />}
          {t === "ring" && <Seg title="ডেটা চলে" value={oneWay ? 1 : 0} options={[[1, "একদিকে"], [0, "দুদিকে"]] as const} onChange={(x) => set({ oneWay: !!x })} />}
        </div>
      </div>
      <div className="nd-scroll-thin -mx-1 mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="aspect-[56/34] w-full min-w-[440px] rounded-2xl bg-muted/40" role="img" aria-label={TOPOLOGY_INFO[t].bn}>
          <defs>
            <marker id="net-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" className="fill-foreground" />
            </marker>
          </defs>
          {g.links.map(([a, b], i) => {
            const p = pos[a];
            const q = pos[b];
            const dead = cutLinks.includes(i) || cutNodes.includes(a) || cutNodes.includes(b);
            const backbone = a.startsWith("B") && b.startsWith("B");
            const busy = traffic[`${a}|${b}`] ?? 0;
            const mx = (p.x + q.x) / 2;
            const my = (p.y + q.y) / 2;
            return (
              <g key={i} onClick={() => set({ cutLinks: toggle(cutLinks, i) })} className="cursor-pointer">
                <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth={18} className="stroke-transparent" />
                <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth={load && !dead ? 2 + (busy / peak) * 11 : backbone ? 6 : 3} strokeDasharray={dead ? "6 6" : undefined} className={dead ? "stroke-danger" : load && busy === peak ? "stroke-warning" : backbone ? "stroke-foreground" : "stroke-muted-foreground"} />
                {one && !dead && <line x1={p.x} y1={p.y} x2={mx} y2={my} strokeWidth={3} markerEnd="url(#net-arrow)" className="stroke-transparent" />}
                {load && busy > 0 && t !== "mesh" && (
                  <text x={mx} y={my - 6} textAnchor="middle" className="fill-foreground stroke-card font-mono text-[13px] font-bold" strokeWidth={4} paintOrder="stroke">{busy}</text>
                )}
              </g>
            );
          })}
          {g.nodes
            .filter((x) => !x.startsWith("B"))
            .map((id) => {
              const p = pos[id];
              const dead = cutNodes.includes(id);
              const pc = id.startsWith("PC");
              const got = arrived && (id === dst ? "ok" : packet.spread.includes(id) ? "drop" : null);
              return (
                <g key={id} transform={`translate(${p.x},${p.y})`} onClick={() => set({ cutNodes: toggle(cutNodes, id) })} className="cursor-pointer">
                  {pc ? <rect x={-22} y={-17} width={44} height={34} rx={8} className={dead ? "fill-danger-soft stroke-danger" : got === "ok" ? "fill-success-soft stroke-success" : got === "drop" ? "fill-warning-soft stroke-warning" : id === src ? "fill-card stroke-primary" : "fill-card stroke-foreground"} strokeWidth={2.5} /> : <rect x={-30} y={-14} width={60} height={28} rx={14} className={dead ? "fill-danger-soft stroke-danger" : "fill-foreground stroke-foreground"} strokeWidth={2} />}
                  <text y={pc ? 5 : 4} textAnchor="middle" className={cn("font-mono text-[13px] font-bold", !pc && !dead ? "fill-background" : "fill-foreground")}>
                    {id === "SW" ? (hub ? "Hub" : "Switch") : id === "ROOT" ? "Root" : id}
                  </text>
                </g>
              );
            })}
          {at && <circle cx={at.x} cy={at.y} r={8} className="fill-warning stroke-white transition-all" style={{ transitionDuration: `${speed * 0.7}ms` }} strokeWidth={2} />}
        </svg>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">কোনো তার বা যন্ত্রে ট্যাপ করলে সেটি নষ্ট (লাল) হবে, আবার ট্যাপ করলে ঠিক হবে।</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button type="button" onClick={breakOne} className={cn(chip(false), "inline-flex items-center gap-1.5")}><Dices className="size-4" /> যেকোনো একটি তার কাটো</button>
        <button type="button" onClick={() => set(CLEAN)} disabled={!cutLinks.length && !cutNodes.length} className={cn(chip(false), "inline-flex items-center gap-1.5 disabled:opacity-40")}><Wrench className="size-4" /> সব ঠিক করো</button>
        <button type="button" aria-pressed={load} onClick={() => set({ load: !load })} className={chip(load)}>তারের চাপ দেখাও</button>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2 rounded-2xl bg-muted/60 p-3">
        {([["প্রেরক", src, "src"], ["প্রাপক", dst, "dst"]] as const).map(([l, v, k]) => (
          <label key={k} className="block">
            <span className={label}>{l}</span>
            <select value={v} onChange={(e) => set({ [k]: e.target.value })} className={pick}>
              {pcs.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
        ))}
        <button type="button" onClick={send} disabled={src === dst} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40">
          <Send className="size-4" /> প্যাকেট পাঠাও
        </button>
        <Seg value={speed} options={[[1000, "ধীরে"], [500, "মাঝারি"], [200, "দ্রুত"]] as const} onChange={setSpeed} />
      </div>
      {note && <p role="status" className="mt-2 rounded-xl bg-muted/50 px-3 py-2 text-sm">{note}</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Tile name="যোগাযোগ করতে পারছে" className={reach.ok === reach.total ? "bg-success-soft" : reach.ok === 0 ? "bg-danger-soft" : "bg-warning-soft"}>
          {reach.ok}/{reach.total} {one ? "দিক" : "জোড়া"}
          {busDown && <span className="block font-sans text-xs font-normal">মূল তার ভাঙায় পুরো বাস অচল</span>}
        </Tile>
        <Tile name="তার লাগে">
          {t === "bus" ? `মূল তার + ${n}` : linksNeeded(t, n)}
          {t === "mesh" && <span className="block text-sm font-normal"><MathTex tex={`\\frac{n(n-1)}{2} = \\frac{${n} \\times ${n - 1}}{2}`} /></span>}
        </Tile>
      </div>

      <h4 className="mb-2 mt-5 text-sm font-bold">{n}টি কম্পিউটারে পাঁচ টপোলজির তুলনা</h4>
      <div className="nd-scroll-thin overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-max text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr>
              {["টপোলজি", "তার", "একটি তার কাটলে চলে", "একটি যন্ত্র নষ্ট হলে চলে"].map((h) => <th key={h} className="px-3 py-1.5">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {table.map((r) => (
              <tr key={r.k} onClick={() => set({ t: r.k, ...CLEAN })} className={cn("cursor-pointer border-t border-border/60 hover:bg-muted/50", r.k === t && "bg-warning-soft")}>
                <td className="px-3 py-1.5 font-semibold">{TOPOLOGY_INFO[r.k].bn.replace(" টপোলজি", "")}</td>
                <td className="px-3 py-1.5 font-mono">{r.k === "bus" ? `1 + ${n}` : r.links}</td>
                <td className="px-3 py-1.5 font-mono">{r.cable}%</td>
                <td className="px-3 py-1.5 font-mono">{r.node}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">সবচেয়ে খারাপ জায়গায় ভাঙলে কত শতাংশ যোগাযোগ টিকে থাকে।</p>
      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        {([["সুবিধা", TOPOLOGY_INFO[t].pros, "bg-success-soft/60"], ["অসুবিধা", TOPOLOGY_INFO[t].cons, "bg-danger-soft/60"]] as const).map(([h, xs, c]) => (
          <div key={h} className={cn("rounded-2xl p-3", c)}>
            <p className="mb-1 font-bold">{h}</p>
            <ul className="list-disc pl-4">
              {xs.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </Bench>
  );
}

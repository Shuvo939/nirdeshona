"use client";

import { M } from "@/components/course-kit/maths-text";
import { gate, GATE_INFO, GATES, type GateKind } from "@/lib/ict/logic";
import { cn } from "@/lib/utils";

import { Bench, label, PlayerBar, Seg, useBench, usePlayer, type Experiment } from "@/components/course-kit/bench";
import { GateShape } from "./gate-shape";
import { Bit, TruthTable } from "./shared";

type S = { g: GateKind; n: number; ins: boolean[]; waves: boolean[][]; view: "one" | "all" | "wave" };
const T = 8;
const wave = (...rows: string[]) => rows.map((r) => [...r].map((c) => c === "1"));
const START = wave("00110011", "01010101", "00001111", "00110101");

const EXPERIMENTS: Experiment<S>[] = [
  { title: "সাত গেট, একই ইনপুট", ask: "A = 1, B = 0। কোন কোন গেট ১ দিচ্ছে? ইনপুট বদলে 1, 1 করো।", see: "1, 0-তে OR, NAND, XOR ১ দেয়। 1, 1-তে AND, OR, XNOR। NAND, NOR, XNOR সব সময় AND, OR, XOR-এর উল্টো।", set: { view: "all", n: 2, ins: [true, false, false, false] } },
  { title: "NAND দিয়ে NOT", ask: "NAND বাছাই করা, দুই ইনপুটই সমান রাখো: 0, 0 তারপর 1, 1। আউটপুট কী হয়?", see: "দুই ইনপুট সমান হলে NAND ঠিক NOT-এর মতো: 0 দিলে 1, 1 দিলে 0। তাই শুধু NAND দিয়েই সব গেট বানানো যায়।", set: { view: "one", g: "NAND", n: 2, ins: [false, false, false, false] } },
  { title: "ইনপুট বাড়ালে", ask: "XOR-এ ৪টি ইনপুট। একটা একটা করে ১ করো। আউটপুট কখন ১?", see: "১-এর সংখ্যা বিজোড় হলে (১ বা ৩টি) আউটপুট ১, জোড় হলে ০। ভুল ধরার প্যারিটি বিট এভাবেই বানানো হয়।", set: { view: "one", g: "XOR", n: 4, ins: [false, false, false, false] } },
  { title: "সময়ের সঙ্গে সংকেত", ask: "AND গেটে দুটি সংকেত আসছে। চালাও, তারপর B-র ঘর চেপে সংকেত বদলাও। গেট বদলে OR করো।", see: "AND-এর আউটপুট শুধু সেই সময়টুকু ১, যখন দুই সংকেতই ১। OR-এ যেকোনো একটি ১ থাকলেই আউটপুট ১।", set: { view: "wave", g: "AND", n: 2, waves: START } },
];

/** The seven gates: one at a time, all at once on the same inputs, or fed with signals over time. */
export function GatesLab({ gate: g0 = "AND" }: { gate?: GateKind }) {
  const bench = useBench<S>({ g: g0, n: 2, ins: [false, false, false, false], waves: START, view: "one" });
  const { g, n, ins, waves, view } = bench.s;
  const set = bench.set;
  const p = usePlayer(T, view);
  const count = g === "NOT" && view !== "all" ? 1 : n;
  const live = ins.slice(0, count);
  const of = (k: GateKind, x: boolean[]) => gate(k, k === "NOT" ? x.slice(0, 1) : x);
  const out = of(g, live);
  const rows = Array.from({ length: 2 ** count }, (_, m) => {
    const bits = Array.from({ length: count }, (_, i) => !!((m >> (count - 1 - i)) & 1));
    return [...bits.map(Number), Number(gate(g, bits))];
  });
  const row = live.reduce((m, b) => m * 2 + Number(b), 0);
  const names = [..."ABCD"].slice(0, count);
  const inputs = (
    <div className={cn("flex gap-2", view === "one" ? "flex-col" : "flex-wrap gap-x-4")}>
      {live.map((b, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-4 font-mono text-sm font-bold">{names[i]}</span>
          <Bit on={b} label={`${names[i]} = ${b ? 1 : 0}`} onClick={() => set({ ins: ins.map((v, j) => (j === i ? !v : v)) })} />
        </div>
      ))}
    </div>
  );
  const line = (bits: boolean[], y: number, cls: string) => {
    const w = 300 / T;
    const d = bits.map((b, i) => `${i ? "L" : "M"}${i * w},${b ? y : y + 22} L${(i + 1) * w},${b ? y : y + 22}`).join(" ");
    return <path d={d} fill="none" strokeWidth={2.5} className={cls} />;
  };
  const outWave = Array.from({ length: T }, (_, t) => of(g, waves.slice(0, count).map((w) => w[t])));

  return (
    <Bench lab="gates" bench={bench} experiments={EXPERIMENTS} reading={[["গেট", g], ["ইনপুট", live.map(Number).join(", ")], ["আউটপুট", Number(out)]]}>
      <div className="flex flex-wrap gap-x-5 gap-y-3">
        <Seg title="যেভাবে দেখবে" value={view} options={[["one", "একটি গেট"], ["all", "সব একসঙ্গে"], ["wave", "সময়ের সঙ্গে"]] as const} onChange={(v) => set({ view: v })} />
        {(g !== "NOT" || view === "all") && <Seg title="ইনপুট" value={n} options={[[2, "২টি"], [3, "৩টি"], [4, "৪টি"]] as const} onChange={(k) => set({ n: k })} />}
      </div>
      {view !== "all" && <div className="mt-3"><Seg title="গেট" value={g} options={GATES.map((k) => [k, k] as const)} onChange={(k) => set({ g: k })} /></div>}

      {view === "one" && (
        <>
          <div className="mt-4 grid items-center gap-4 sm:grid-cols-[auto_1fr]">
            <div className="flex items-center gap-3">
              {inputs}
              <svg viewBox="0 0 120 80" className="h-24 w-36 text-foreground" aria-hidden>
                <GateShape kind={g} x={15} y={10} w={80} h={60} on={out} />
                <line x1={95} y1={40} x2={118} y2={40} className={out ? "stroke-success" : "stroke-muted-foreground"} strokeWidth={3} />
              </svg>
              <span className={cn("grid size-12 place-items-center rounded-full font-mono text-xl font-bold", out ? "bg-success text-background" : "bg-muted text-muted-foreground")} aria-live="polite">
                {out ? 1 : 0}
              </span>
            </div>
            <div className="rounded-2xl bg-muted/50 p-3 text-sm">
              <p className="font-bold">
                {GATE_INFO[g].bn}: <M>{GATE_INFO[g].expr}</M>
              </p>
              <p className="mt-1 text-muted-foreground">{GATE_INFO[g].rule}</p>
            </div>
          </div>
          <div className="mt-4">
            <p className={label}>সারিতে ট্যাপ করলে ইনপুট সেভাবে বসবে</p>
            <TruthTable head={[...names, "Y"]} rows={rows} highlight={row} onRow={(m) => set({ ins: ins.map((v, i) => (i < count ? !!((m >> (count - 1 - i)) & 1) : v)) })} />
          </div>
        </>
      )}

      {view === "all" && (
        <>
          <div className="mt-4">{inputs}</div>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {GATES.map((k) => {
              const y = of(k, live);
              return (
                <li key={k}>
                  <button type="button" onClick={() => set({ g: k, view: "one" })} className={cn("flex w-full items-center gap-2 rounded-2xl p-3 text-left transition", y ? "bg-success-soft" : "bg-muted/60")}>
                    <svg viewBox="10 5 90 70" className="h-10 w-14 shrink-0 text-foreground" aria-hidden>
                      <GateShape kind={k} x={15} y={10} w={80} h={60} on={y} />
                    </svg>
                    <span className="min-w-0 flex-1 font-mono text-sm font-bold">{k}</span>
                    <span className="font-mono text-xl font-bold">{Number(y)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">NOT শুধু A ইনপুট নেয়। কোনো গেটে ট্যাপ করলে সেটির বিস্তারিত খুলবে।</p>
        </>
      )}

      {view === "wave" && (
        <div className="mt-4">
          <PlayerBar p={p} name="সময়" />
          <div className="mt-3 flex flex-col gap-3">
            {[...names.map((x, i) => [x, waves[i], i] as const), ["Y", outWave, -1] as const].map(([name, w, i]) => (
              <div key={name} className="flex items-center gap-2">
                <span className={cn("w-4 shrink-0 font-mono text-sm font-bold", i < 0 && "text-success")}>{name}</span>
                <div className="min-w-0 flex-1">
                  <svg viewBox="0 0 300 30" preserveAspectRatio="none" className="h-8 w-full" aria-hidden>
                    <rect x={(p.i * 300) / T} y={0} width={300 / T} height={30} className="fill-warning-soft" />
                    {line(w, 4, i < 0 ? "stroke-success" : "stroke-foreground")}
                  </svg>
                  <div className="grid grid-cols-8 gap-0.5">
                    {w.map((b, t) =>
                      i < 0 ? (
                        <span key={t} className="text-center font-mono text-sm font-bold">{Number(b)}</span>
                      ) : (
                        <button key={t} type="button" onClick={() => set({ waves: waves.map((x, k) => (k === i ? x.map((v, u) => (u === t ? !v : v)) : x)) })} aria-label={`${name}, সময় ${t + 1}`} aria-pressed={b} className={cn("h-8 rounded-md font-mono text-sm font-bold", b ? "bg-success text-background" : "bg-muted text-muted-foreground")}>
                          {Number(b)}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 rounded-xl bg-muted/50 px-3 py-2 text-sm">
            সময় {p.i + 1}: {names.map((x, i) => `${x} = ${Number(waves[i][p.i])}`).join(", ")} হলে Y = <b>{Number(outWave[p.i])}</b>। {GATE_INFO[g].rule}।
          </p>
        </div>
      )}
    </Bench>
  );
}

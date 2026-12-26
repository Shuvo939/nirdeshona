"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import { bn, pick, Row, Stepper, svg, t11, t13 } from "./ch4";
import { FigFrame } from "./frame";

/* Chapter 5 figures: languages, translators, flowcharts and how a C program behaves. Most can be tried by hand. */
const panel = "rounded-2xl border border-border bg-card p-4";
const codeBox = "whitespace-pre-wrap rounded-2xl bg-muted p-3.5 font-mono text-[13px] leading-relaxed";
const wrap = "mx-auto max-w-lg";
const cell = "grid h-11 min-w-11 place-items-center rounded-xl px-1.5 font-mono text-[15px] font-bold";

const LEVELS = [
  { t: "মেশিন", gen: "১ম প্রজন্ম", code: "10110000 00000101\n00000100 00000011", md: "শুধু 0 আর 1। কম্পিউটার সরাসরি বোঝে, মানুষের পক্ষে লেখা প্রায় অসম্ভব।", near: 0 },
  { t: "অ্যাসেম্বলি", gen: "২য় প্রজন্ম", code: "MOV AL, 5\nADD AL, 3", md: "সংখ্যার বদলে ছোট শব্দ (নেমোনিক)। তবু প্রসেসরের রেজিস্টার চিনতে হয়।", near: 1 },
  { t: "উচ্চস্তর", gen: "৩য় প্রজন্ম", code: "sum = 5 + 3;", md: "গণিতের মতোই লেখা। যন্ত্র বদলালেও একই কোড চলে।", near: 2 },
  { t: "অতি উচ্চস্তর", gen: "৪র্থ প্রজন্ম", code: "SELECT 5 + 3;", md: "কীভাবে করবে তা নয়, কী চাই শুধু সেটুকু বলা।", near: 3 },
  { t: "স্বাভাবিক", gen: "৫ম প্রজন্ম", code: "পাঁচ আর তিন যোগ করে বলো", md: "মানুষের মুখের ভাষার কাছাকাছি; কৃত্রিম বুদ্ধিমত্তা এর অর্থ বোঝে।", near: 4 },
];
/** The same sum, 5 + 3, in each generation of language. */
export function LangLadder() {
  const [i, setI] = useState(2);
  const l = LEVELS[i];
  return (
    <FigFrame caption="একই কাজ ৫ + ৩, পাঁচ প্রজন্মের ভাষায়। একটি বেছে নাও">
      <div className={wrap}>
        <Row>{LEVELS.map((x, k) => <button key={x.t} type="button" aria-pressed={k === i} className={pick(k === i)} onClick={() => setI(k)}>{x.t}</button>)}</Row>
        <div className="mt-4 flex items-center justify-between text-xs font-semibold text-muted-foreground"><span>যন্ত্রের কাছে</span><span>মানুষের কাছে</span></div>
        <div className="mt-1.5 grid grid-cols-5 gap-1" aria-hidden>{LEVELS.map((x, k) => <span key={x.t} className={cn("h-2 rounded-full transition", k <= l.near ? "bg-success" : "bg-muted")} />)}</div>
        <div className={cn(panel, "mt-3")} aria-live="polite">
          <p className="font-bold">{l.t} ভাষা <span className="ml-1 text-sm font-semibold text-muted-foreground">{l.gen}</span></p>
          <pre className={cn(codeBox, "mt-2")}>{l.code}</pre>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{l.md}</p>
        </div>
      </div>
    </FigFrame>
  );
}

const RACE = ['printf("এক");', 'printf("দুই");', 'printf("তিন");', 'printf("চার");'];
const SAY = ["এক", "দুই", "তিন", "চার"];
/** Compiler and interpreter work through the same four lines, one with a mistake in it if you like. */
export function TranslatorRace() {
  const [bad, setBad] = useState(true);
  const [step, setStep] = useState(0);
  const done = 5;
  const compiled = step >= 1;
  const cOut = compiled && !bad ? SAY.slice(0, Math.max(0, step - 1)) : [];
  const stopAt = bad ? 2 : 4;
  const iOut = SAY.slice(0, Math.min(step, stopAt));
  const line = (k: number) => (bad && k === 2 ? 'printf("তিন")' : RACE[k]);
  const side = (title: string, sub: string, mark: (k: number) => "" | "ok" | "bad" | "now", out: string[], note: string) => (
    <div className={cn(panel, "p-3")}>
      <p className="font-bold">{title}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
      <ol className="mt-2 flex flex-col gap-1">
        {RACE.map((_, k) => {
          const m = mark(k);
          return <li key={k} className={cn("rounded-lg px-2 py-1.5 font-mono text-[12.5px] transition", m === "bad" ? "bg-danger/15 text-danger" : m === "now" ? "bg-foreground text-background" : m === "ok" ? "bg-success/15" : "bg-muted")}>{k + 1}  {line(k)}</li>;
        })}
      </ol>
      <p className="mt-2 min-h-10 rounded-lg bg-foreground px-2.5 py-2 font-mono text-[13px] text-background">{out.join(" ") || "…"}</p>
      <p className="mt-1.5 min-h-10 text-[13px] leading-snug text-muted-foreground" aria-live="polite">{note}</p>
    </div>
  );
  return (
    <FigFrame caption="একই প্রোগ্রাম দুই অনুবাদকে। ‘পরের ধাপ’ চাপতে থাকো, ভুল রেখে ও ভুল সরিয়ে দুবার দেখো">
      <div className={wrap}>
        <Row>
          <button type="button" className={pick(true)} onClick={() => setStep(step >= done ? 0 : step + 1)}>{step >= done ? "আবার শুরু" : "পরের ধাপ"}</button>
          <button type="button" aria-pressed={bad} className={pick(false)} onClick={() => { setBad(!bad); setStep(0); }}>{bad ? "৩ নং লাইনে ; নেই" : "কোনো ভুল নেই"}</button>
        </Row>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {side("কম্পাইলার", "আগে পুরোটা অনুবাদ, পরে চালানো", (k) => (!compiled ? "" : bad ? (k === 2 ? "bad" : "ok") : step - 2 === k ? "now" : "ok"), cOut, !compiled ? "এখনো শুরু হয়নি।" : bad ? "পুরো কোড পড়ে ভুলের তালিকা দিল। একটি লাইনও চলেনি।" : step === 1 ? "পুরো কোড অনুবাদ হয়ে অবজেক্ট কোড তৈরি।" : "তৈরি ফাইলটি দ্রুত চলছে।")}
          {side("ইন্টারপ্রেটার", "এক লাইন অনুবাদ, সঙ্গে সঙ্গে চালানো", (k) => (k < Math.min(step, stopAt) ? "ok" : bad && k === 2 && step > 2 ? "bad" : ""), iOut, !step ? "এখনো শুরু হয়নি।" : bad && step > 2 ? "৩ নম্বর লাইনে এসে থেমে গেল। আগের দুই লাইনের ফল কিন্তু এসেছে।" : "একটি করে লাইন অনুবাদ করে চালাচ্ছে।")}
        </div>
      </div>
    </FigFrame>
  );
}

const S = "fill-card stroke-foreground";
const SYMBOLS = [
  { n: "টার্মিনাল", en: "Terminal", use: "শুরু ও শেষ বোঝায়। প্রতিটি ফ্লোচার্টে একটি শুরু থাকে।", eg: "শুরু / শেষ", d: <rect x={10} y={16} width={80} height={36} rx={18} className={S} strokeWidth={2} /> },
  { n: "ইনপুট/আউটপুট", en: "Input / Output", use: "ডেটা নেওয়া বা ফল দেখানো।", eg: "a, b পড়ো", d: <path d="M22 14H94L78 54H6Z" className={S} strokeWidth={2} /> },
  { n: "প্রক্রিয়া", en: "Process", use: "হিসাব করা বা মান বসানো।", eg: "s = a + b", d: <rect x={10} y={14} width={80} height={40} className={S} strokeWidth={2} /> },
  { n: "সিদ্ধান্ত", en: "Decision", use: "শর্ত যাচাই। দুটি পথ বের হয়: হ্যাঁ ও না।", eg: "a > b ?", d: <path d="M50 6L94 34L50 62L6 34Z" className={S} strokeWidth={2} /> },
  { n: "সংযোগ", en: "Connector", use: "বড় চার্টের এক অংশ থেকে অন্য অংশে যাওয়া বোঝায়।", eg: "A", d: <circle cx={50} cy={34} r={18} className={S} strokeWidth={2} /> },
  { n: "প্রবাহরেখা", en: "Flow line", use: "কাজ কোন দিকে এগোবে, তীর দিয়ে দেখায়।", eg: "→", d: <path d="M10 34H84M72 22L86 34L72 46" className="fill-none stroke-foreground" strokeWidth={3} /> },
];
/** The six flowchart symbols; tapping one says what it is for. */
export function FlowSymbols() {
  const [i, setI] = useState(3);
  const s = SYMBOLS[i];
  return (
    <FigFrame caption="ফ্লোচার্টের ছয়টি প্রতীক; প্রতিটিতে চাপ দাও">
      <div className={wrap}>
        <div className="grid grid-cols-3 gap-2">
          {SYMBOLS.map((x, k) => (
            <button key={x.en} type="button" aria-pressed={k === i} onClick={() => setI(k)} className={cn("flex flex-col items-center rounded-2xl border-2 bg-card px-1 pb-2.5 pt-1 text-[13px] font-bold transition active:scale-95", k === i ? "border-foreground" : "border-border")}>
              <svg viewBox="0 0 100 68" className="h-14 w-full" aria-hidden>{x.d}</svg>
              {x.n}
            </button>
          ))}
        </div>
        <div className={cn(panel, "mt-3")} aria-live="polite">
          <p className="font-bold">{s.n} <span className="text-sm font-semibold text-muted-foreground">({s.en})</span></p>
          <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{s.use} ভেতরে লেখা থাকে, যেমন <span className="font-mono font-bold text-foreground">{s.eg}</span></p>
        </div>
      </div>
    </FigFrame>
  );
}

const marker = (id: string) => (
  <defs>
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" className="fill-foreground" /></marker>
  </defs>
);
const THREE = [
  { t: "ক্রম", en: "Sequence", md: "একটির পর একটি কাজ, কোনোটি বাদ যায় না।", path: "M180 24V196", d: (<>{[24, 92, 160].map((y, k) => <g key={y}><rect x={120} y={y} width={120} height={40} className={S} strokeWidth={2} /><text x={180} y={y + 25} textAnchor="middle" className={t13}>কাজ {bn(k + 1)}</text></g>)}<g className="stroke-foreground" strokeWidth={2} markerEnd="url(#s3)"><path d="M180 64V90" /><path d="M180 132V158" /></g></>) },
  { t: "নির্বাচন", en: "Selection", md: "শর্ত দেখে দুটি পথের একটি বেছে নেওয়া। যেমন if-else।", path: "M180 10V52H70V134V188H180V206", d: (<><path d="M180 16L250 52L180 88L110 52Z" className={S} strokeWidth={2} /><text x={180} y={57} textAnchor="middle" className={t13}>শর্ত ?</text>{[["কাজ ১", 20], ["কাজ ২", 240]].map(([t, x]) => <g key={t}><rect x={x as number} y={114} width={100} height={40} className={S} strokeWidth={2} /><text x={(x as number) + 50} y={139} textAnchor="middle" className={t13}>{t}</text></g>)}<g className="fill-none stroke-foreground" strokeWidth={2} markerEnd="url(#s3)"><path d="M110 52H70V112" /><path d="M250 52H290V112" /><path d="M70 154V188H176" /><path d="M290 154V188H184" /><path d="M180 188V208" /></g><text x={74} y={44} className="fill-success text-[13px] font-bold">হ্যাঁ</text><text x={264} y={44} className="fill-danger text-[13px] font-bold">না</text></>) },
  { t: "লুপ", en: "Repetition", md: "শর্ত সত্য থাকা পর্যন্ত একই কাজ বারবার। যেমন for, while।", path: "M150 10V60V146H40V60H110H150V60H280V200", d: (<><path d="M150 22L220 60L150 98L80 60Z" className={S} strokeWidth={2} /><text x={150} y={65} textAnchor="middle" className={t13}>শর্ত ?</text><rect x={95} y={128} width={110} height={40} className={S} strokeWidth={2} /><text x={150} y={153} textAnchor="middle" className={t13}>কাজ</text><g className="fill-none stroke-foreground" strokeWidth={2} markerEnd="url(#s3)"><path d="M150 98V126" /><path d="M95 148H40V60H78" /><path d="M220 60H280V200" /></g><text x={158} y={117} className="fill-success text-[13px] font-bold">হ্যাঁ</text><text x={236} y={52} className="fill-danger text-[13px] font-bold">না</text><text x={290} y={196} className={t11}>লুপ শেষ</text></>) },
];
/** The three control structures every program is made of. */
export function ThreeStructures() {
  const [i, setI] = useState(0);
  const s = THREE[i];
  return (
    <FigFrame caption="তিনটি কন্ট্রোল স্ট্রাকচার; যেকোনো প্রোগ্রাম এই তিনটি মিলিয়েই তৈরি">
      <Row>{THREE.map((x, k) => <button key={x.en} type="button" aria-pressed={k === i} className={pick(k === i)} onClick={() => setI(k)}>{x.t}</button>)}</Row>
      <svg key={i} viewBox="0 0 360 216" className={cn(svg, "mt-3")} role="img" aria-label={`${s.t} (${s.en})`}>
        {marker("s3")}
        {s.d}
        <circle r={6} className="fill-warning"><animateMotion dur="4s" repeatCount="indefinite" path={s.path} /></circle>
      </svg>
      <p className="text-center text-[15px]"><b>{s.t} ({s.en}):</b> <span className="text-muted-foreground">{s.md}</span></p>
    </FigFrame>
  );
}

/** The flowchart of "the larger of two numbers", for a phone. */
export function FlowLarger() {
  return (
    <FigFrame caption="ফ্লোচার্ট: দুটি সংখ্যার বড়টি বের করা">
      <svg viewBox="0 0 360 390" className={svg} role="img" aria-label="দুটি সংখ্যার বড়টি বের করার ফ্লোচার্ট">
        {marker("fl")}
        <rect x={120} y={8} width={120} height={38} rx={19} className="fill-foreground" />
        <text x={180} y={32} textAnchor="middle" className="fill-background text-[14px] font-bold">শুরু</text>
        <path d="M122 74H258L238 114H102Z" className={S} strokeWidth={2} />
        <text x={180} y={99} textAnchor="middle" className={t13}>A, B ইনপুট নাও</text>
        <path d="M180 142L252 184L180 226L108 184Z" className={S} strokeWidth={2} />
        <text x={180} y={189} textAnchor="middle" className="fill-foreground text-[14px] font-bold">A &gt; B ?</text>
        {[["A দেখাও", 14], ["B দেখাও", 222]].map(([t, x]) => (
          <g key={t}>
            <path d={`M${(x as number) + 16} 250h108l-16 40h-108z`} className={S} strokeWidth={2} />
            <text x={(x as number) + 62} y={275} textAnchor="middle" className={t13}>{t}</text>
          </g>
        ))}
        <rect x={120} y={340} width={120} height={38} rx={19} className="fill-foreground" />
        <text x={180} y={364} textAnchor="middle" className="fill-background text-[14px] font-bold">শেষ</text>
        <g className="fill-none stroke-foreground" strokeWidth={2} markerEnd="url(#fl)">
          <path d="M180 46V72" /><path d="M180 114V140" /><path d="M108 184H76V248" /><path d="M252 184H284V248" /><path d="M76 290V314H172V338" /><path d="M284 290V314H188V338" />
        </g>
        <text x={78} y={176} className="fill-success text-[13px] font-bold">হ্যাঁ</text>
        <text x={262} y={176} className="fill-danger text-[13px] font-bold">না</text>
        <circle r={6} className="fill-warning"><animateMotion dur="5s" repeatCount="indefinite" path="M180 26V94V184H76V270V314H172V358" /></circle>
      </svg>
    </FigFrame>
  );
}

const VARS = [
  { name: "age", type: "int", v: "17", size: 4, addr: "1000" },
  { name: "gpa", type: "float", v: "4.75", size: 4, addr: "1004" },
  { name: "grade", type: "char", v: "'A'", size: 1, addr: "1008" },
  { name: "pi", type: "double", v: "3.14159", size: 8, addr: "1016" },
];
/** Variables in memory: one block per byte, with the name, type and address of each. */
export function MemoryCells() {
  return (
    <FigFrame caption="মেমোরিতে ভেরিয়েবল; প্রতিটি ছোট ঘর ১ বাইট">
      <div className={cn(wrap, "flex flex-col gap-3")}>
        {VARS.map((v) => (
          <div key={v.name} className="grid grid-cols-[4.5rem_1fr] items-center gap-3">
            <div className="text-right leading-tight"><p className="font-mono text-[15px] font-bold">{v.name}</p><p className="font-mono text-xs text-muted-foreground">{v.type}</p></div>
            <div>
              <div className="relative grid h-11 grid-cols-8">
                {Array.from({ length: v.size }, (_, k) => <span key={k} className={cn("border-background/25 bg-foreground", k ? "border-l" : "rounded-l-lg", k === v.size - 1 && "rounded-r-lg")} />)}
                <span className={cn("absolute inset-y-0 left-0 grid place-items-center font-mono text-[15px] font-bold text-background [&>b]:bg-foreground [&>b]:px-1", v.size === 1 ? "w-[12.5%] text-[12px]" : v.size === 4 ? "w-1/2" : "w-full")}><b>{v.v}</b></span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">ঠিকানা {v.addr}, {bn(v.size)} বাইট</p>
            </div>
          </div>
        ))}
      </div>
    </FigFrame>
  );
}

const PUT = [{ t: "65", n: 65 }, { t: "3.75", n: 3.75 }, { t: "'B'", n: 66 }];
const TYPES = ["int", "float", "char"] as const;
/** Put a value in a box of another type and see what is kept. */
export function TypeBox() {
  const [ty, setTy] = useState<(typeof TYPES)[number]>("int");
  const [p, setP] = useState(1);
  const n = PUT[p].n;
  const kept = ty === "float" ? n : Math.trunc(n);
  const show = ty === "int" ? [String(kept), "%d"] : ty === "float" ? [n.toFixed(2), "%.2f"] : [kept < 32 ? "ছাপা যায় না" : String.fromCharCode(kept), "%c"];
  const why = ty === "int" ? (p === 1 ? "int দশমিক অংশ রাখতে পারে না, তাই .75 কেটে গেছে।" : p === 2 ? "অক্ষর আসলে একটি সংখ্যা (ASCII কোড), তাই 'B' রাখলে 66 থাকে।" : "পূর্ণসংখ্যা ঠিকঠাক আছে।") : ty === "float" ? (p === 1 ? "দশমিকসহ পুরো মান আছে।" : "পূর্ণসংখ্যা রাখা গেছে, এখন এটি দশমিক সংখ্যা।") : p === 1 ? "char-এ থাকল 3; এটি ছাপানোর মতো কোনো অক্ষরের কোড নয়।" : "char-এ ASCII কোড থাকে; %c দিলে সেই কোডের অক্ষর দেখায়।";
  return (
    <FigFrame caption="একই মান ভিন্ন টাইপের বাক্সে রাখলে কী হয়">
      <div className={wrap}>
        <Row>{TYPES.map((x) => <button key={x} type="button" aria-pressed={x === ty} className={cn(pick(x === ty), "font-mono")} onClick={() => setTy(x)}>{x}</button>)}</Row>
        <div className="mt-2"><Row>{PUT.map((x, k) => <button key={x.t} type="button" aria-pressed={k === p} className={cn(pick(k === p), "font-mono")} onClick={() => setP(k)}>{x.t}</button>)}</Row></div>
        <pre className={cn(codeBox, "mt-3")}>{`${ty} x = ${PUT[p].t};\nprintf("${show[1]}", x);`}</pre>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center" aria-live="polite">
          <div className="rounded-2xl bg-muted p-3"><p className="text-xs text-muted-foreground">বাক্সে থাকল</p><p className="font-mono text-xl font-bold">{kept}</p></div>
          <div className="rounded-2xl bg-foreground p-3 text-background"><p className="text-xs opacity-70">পর্দায় দেখাল</p><p className="font-mono text-xl font-bold">{show[0]}</p></div>
        </div>
        <p className="mt-2 min-h-11 text-center text-[15px] leading-relaxed text-muted-foreground">{why}</p>
      </div>
    </FigFrame>
  );
}

/** %W.Pf: choose the width and the decimals and count the places on the screen. */
export function FormatLab() {
  const [w, setW] = useState(8);
  const [p, setP] = useState(2);
  const out = (3.14159).toFixed(p).padStart(w, " ");
  return (
    <FigFrame caption="ফরম্যাট স্পেসিফায়ারে ঘরের সংখ্যা ও দশমিকের অঙ্ক ঠিক করা">
      <div className={wrap}>
        <pre className={cn(codeBox, "text-center text-[15px]")}>{`printf("%${w || ""}.${p}f", 3.14159);`}</pre>
        <div className="mt-3 flex flex-wrap justify-center gap-1" aria-live="polite" aria-label={out}>
          {[...out].map((c, i) => <span key={i} className={cn("grid h-10 w-8 place-items-center rounded-lg font-mono text-base font-bold", c === " " ? "border border-dashed border-border bg-card" : "bg-foreground text-background")}>{c}</span>)}
        </div>
        <p className="mt-2 text-center text-sm text-muted-foreground">মোট {bn(out.length)} ঘর{out.startsWith(" ") ? `, বাঁয়ে ${bn(out.length - out.trimStart().length)}টি ফাঁকা` : w && out.length > w ? "; জায়গায় না ধরলে ঘর নিজেই বেড়ে যায়" : ""}</p>
        <div className="mt-3"><Row><Stepper label="ঘর" value={w} min={0} max={9} onChange={setW} /><Stepper label="দশমিক" value={p} min={0} max={5} onChange={setP} /></Row></div>
      </div>
    </FigFrame>
  );
}

const OPS: Record<string, { t: string; list: [string, (a: number, b: number) => number | string][] }> = {
  a: { t: "গাণিতিক", list: [["a + b", (a, b) => a + b], ["a - b", (a, b) => a - b], ["a * b", (a, b) => a * b], ["a / b", (a, b) => (b ? Math.trunc(a / b) : "ভুল!")], ["a % b", (a, b) => (b ? a % b : "ভুল!")]] },
  r: { t: "সম্পর্ক", list: [["a > b", (a, b) => +(a > b)], ["a < b", (a, b) => +(a < b)], ["a >= b", (a, b) => +(a >= b)], ["a == b", (a, b) => +(a === b)], ["a != b", (a, b) => +(a !== b)]] },
  l: { t: "যৌক্তিক", list: [["a > 5 && b > 5", (a, b) => +(a > 5 && b > 5)], ["a > 5 || b > 5", (a, b) => +(a > 5 || b > 5)], ["!(a > 5)", (a) => +!(a > 5)]] },
};
/** Change a and b and read every operator's answer. */
export function OpTry({ kind = "a" }: { kind?: keyof typeof OPS }) {
  const [k, setK] = useState(kind);
  const [a, setA] = useState(7);
  const [b, setB] = useState(2);
  return (
    <FigFrame caption="a ও b বদলাও; প্রতিটি অপারেটরের ফল দেখো (দুটিই int)">
      <div className={wrap}>
        <Row>{Object.entries(OPS).map(([id, o]) => <button key={id} type="button" aria-pressed={id === k} className={pick(id === k)} onClick={() => setK(id)}>{o.t}</button>)}</Row>
        <div className="mt-3"><Row><Stepper label="a" value={a} min={0} max={20} onChange={setA} /><Stepper label="b" value={b} min={0} max={20} onChange={setB} /></Row></div>
        <ul className="mt-3 flex flex-col gap-1.5" aria-live="polite">
          {OPS[k].list.map(([t, f]) => {
            const v = f(a, b);
            return <li key={t} className="flex items-center justify-between rounded-xl bg-muted px-3.5 py-2 font-mono text-[15px]"><span>{t}</span><span className="flex items-center gap-2 font-bold">{k !== "a" && <span className={cn("font-sans text-xs", v ? "text-success" : "text-danger")}>{v ? "সত্য" : "মিথ্যা"}</span>}{v}</span></li>;
          })}
        </ul>
      </div>
    </FigFrame>
  );
}

const EXPR = ["2 + 3 * 4 > 10 && 5 != 5", "2 + 12 > 10 && 5 != 5", "14 > 10 && 5 != 5", "1 && 5 != 5", "1 && 0", "0"];
const EWHY = ["পুরো এক্সপ্রেশন। কোন অপারেটর আগে?", "গুণ সবার আগে: 3 * 4 = 12", "তারপর যোগ: 2 + 12 = 14", "তুলনা: 14 > 10 সত্য, তাই 1", "তুলনা: 5 != 5 মিথ্যা, তাই 0", "সবশেষে &&: 1 && 0 = 0"];
/** An expression worked out one operator at a time, in C's order. */
export function ExprTree() {
  const [i, setI] = useState(0);
  return (
    <FigFrame caption="অগ্রাধিকার মেনে একটি এক্সপ্রেশনের মান বের করা">
      <div className={wrap}>
        <ol className="flex flex-col items-center gap-1.5" aria-live="polite">
          {EXPR.slice(0, i + 1).map((e, k) => <li key={e} className={cn("rounded-xl px-3.5 py-2 text-center font-mono text-[14px] font-bold", k === i ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}>{e}</li>)}
        </ol>
        <p className="my-3 min-h-6 text-center text-[15px]">{EWHY[i]}</p>
        <Row><button type="button" className={pick(true)} onClick={() => setI(i === EXPR.length - 1 ? 0 : i + 1)}>{i === EXPR.length - 1 ? "আবার" : "পরের ধাপ"}</button></Row>
      </div>
    </FigFrame>
  );
}

const LADDER: [number, string][] = [[80, "A+"], [70, "A"], [60, "A-"], [50, "B"], [40, "C"], [33, "D"]];
/** Slide the marks and see how far down the else-if ladder the program goes. */
export function IfPath() {
  const [m, setM] = useState(66);
  const hit = LADDER.findIndex(([n]) => m >= n);
  const at = hit < 0 ? LADDER.length : hit;
  return (
    <FigFrame caption="else-if মই: ওপর থেকে নামতে নামতে প্রথম সত্য শর্তেই থামে, বাকিগুলো আর দেখে না">
      <div className={wrap}>
        <label className="flex items-center gap-3 text-sm font-bold">নম্বর <input type="range" min={0} max={100} value={m} onChange={(e) => setM(Number(e.target.value))} className="h-11 min-w-0 flex-1 accent-foreground" /><span className="w-9 text-right font-mono text-lg">{m}</span></label>
        <ul className="mt-2 flex flex-col gap-1" aria-live="polite">
          {[...LADDER.map(([n, g]) => [`${m} >= ${n}`, g]), ["else", "F"]].map(([c, g], k) => (
            <li key={g} className={cn("flex items-center justify-between rounded-xl px-3.5 py-2 text-[15px] transition", k === at ? "bg-success/20 font-bold" : k < at ? "bg-muted" : "bg-muted opacity-40")}>
              <span className="font-mono">{c}</span><span className="text-sm">{k < at ? "মিথ্যা, নিচে নামো" : k === at ? <>সত্য, গ্রেড <b className="font-mono text-base">{g}</b></> : "দেখা হয়নি"}</span>
            </li>
          ))}
        </ul>
      </div>
    </FigFrame>
  );
}

const DAY = ["শনি", "রবি", "সোম"];
/** switch with and without break: which lines run? */
export function SwitchFall() {
  const [d, setD] = useState(2);
  const [brk, setBrk] = useState(false);
  const runs = (k: number) => (d > 3 ? k === 4 : brk ? k === d : k >= d);
  const out = [...DAY.filter((_, k) => runs(k + 1)), ...(runs(4) ? ["ভুল"] : [])];
  return (
    <FigFrame caption="break না থাকলে মিলে যাওয়া case থেকে নিচের সব চলে (fall-through)">
      <div className={wrap}>
        <Row>
          {[1, 2, 3, 9].map((x) => <button key={x} type="button" aria-pressed={x === d} className={cn(pick(x === d), "font-mono")} onClick={() => setD(x)}>{x}</button>)}
          <button type="button" aria-pressed={brk} className={pick(brk)} onClick={() => setBrk(!brk)}>{brk ? "break আছে" : "break নেই"}</button>
        </Row>
        <div className="mt-3 rounded-2xl bg-muted p-3 font-mono text-[13.5px] leading-loose">
          <p>switch ({d}) {"{"}</p>
          {[...DAY, "ভুল"].map((t, k) => (
            <p key={t} className={cn("rounded-lg px-2 transition", runs(k + 1) ? "bg-success/25 font-bold" : "text-muted-foreground")}>{k < 3 ? `case ${k + 1}:` : "default:"} printf(&quot;{t} &quot;);{brk && k < 3 ? " break;" : ""}</p>
          ))}
          <p>{"}"}</p>
        </div>
        <p className="mt-2 rounded-xl bg-foreground px-3.5 py-2.5 font-mono text-[14px] text-background" aria-live="polite">{out.join(" ")}</p>
      </div>
    </FigFrame>
  );
}

/** for (…): start → test → body → update → test…, drawn for a phone. */
export function LoopCycle() {
  const b = (x: number, y: number, t: string, s: string, dark = false) => (
    <g>
      <rect x={x} y={y} width={128} height={52} rx={12} className={dark ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.6} />
      <text x={x + 64} y={y + 22} textAnchor="middle" className={cn("text-[13px] font-bold", dark ? "fill-background" : "fill-foreground")}>{t}</text>
      <text x={x + 64} y={y + 40} textAnchor="middle" className={cn("font-mono text-[12px]", dark ? "fill-background" : "fill-muted-foreground")}>{s}</text>
    </g>
  );
  return (
    <FigFrame caption="for (i = 1; i <= 5; i++) এর চার অংশ: ১ একবার চলে, তারপর ২ → ৩ → ৪ ঘুরতে থাকে">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="for লুপের চক্র">
        {marker("lc")}
        {b(20, 10, "১. শুরুর মান", "i = 1")}
        {b(20, 110, "২. শর্ত", "i <= 5 ?", true)}
        {b(20, 220, "৩. লুপের কাজ", "{ … }")}
        {b(212, 220, "৪. হালনাগাদ", "i++")}
        {b(212, 10, "লুপ শেষ", "পরের লাইনে")}
        <g className="fill-none stroke-foreground" strokeWidth={2} markerEnd="url(#lc)">
          <path d="M84 62V108" /><path d="M84 162V218" /><path d="M148 246H210" /><path d="M276 220V146H150" /><path d="M148 124H200V36H210" />
        </g>
        <text x={92} y={196} className="fill-success text-[13px] font-bold">সত্য</text>
        <text x={206} y={92} className="fill-danger text-[13px] font-bold">মিথ্যা</text>
        <circle r={6} className="fill-warning"><animateMotion dur="4s" repeatCount="indefinite" path="M84 136V246H276V146H84V136" /></circle>
      </svg>
    </FigFrame>
  );
}

/** Set a for loop's three parts and see each value, the count and the sum. */
export function LoopStepper() {
  const [a, setA] = useState(1);
  const [n, setN] = useState(9);
  const [d, setD] = useState(2);
  const vals: number[] = [];
  for (let i = a; i <= n; i += d) vals.push(i);
  const sum = vals.reduce((x, y) => x + y, 0);
  return (
    <FigFrame caption="শুরু, শেষ ও ধাপ বদলাও; লুপ কতবার চলে আর যোগফল কত হয় দেখো">
      <div className={wrap}>
        <pre className={cn(codeBox, "text-center text-[14px]")}>{`for (i = ${a}; i <= ${n}; i = i + ${d})\n    s = s + i;`}</pre>
        <div className="mt-3 flex min-h-11 flex-wrap justify-center gap-1.5" aria-live="polite">{vals.length ? vals.map((v) => <span key={v} className={cn(cell, "bg-foreground text-background")}>{v}</span>) : <span className="self-center text-sm text-muted-foreground">শর্ত শুরুতেই মিথ্যা, একবারও চলবে না</span>}</div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">{[["চলবে", `${bn(vals.length)} বার`], ["s", String(sum)], ["শেষে i", String(vals.length ? vals[vals.length - 1] + d : a)]].map(([k, v]) => <div key={k} className="rounded-2xl bg-muted p-2.5"><p className="text-xs text-muted-foreground">{k}</p><p className="font-mono text-lg font-bold">{v}</p></div>)}</div>
        <div className="mt-3"><Row><Stepper label="শুরু" value={a} min={0} max={9} onChange={setA} /><Stepper label="শেষ" value={n} min={0} max={15} onChange={setN} /><Stepper label="ধাপ" value={d} min={1} max={5} onChange={setD} /></Row></div>
      </div>
    </FigFrame>
  );
}

const PATTERNS: { t: string; in: string; cols: (i: number, n: number) => number; ch: (i: number, j: number) => string; pad?: (i: number, n: number) => number }[] = [
  { t: "বাড়তি *", in: "j <= i", cols: (i) => i, ch: () => "*" },
  { t: "কমতি *", in: "j <= n - i + 1", cols: (i, n) => n - i + 1, ch: () => "*" },
  { t: "১২৩", in: "j <= i", cols: (i) => i, ch: (_, j) => String(j) },
  { t: "১২২", in: "j <= i", cols: (i) => i, ch: (i) => String(i) },
];
/** A nested loop drawing a pattern one printf at a time. */
export function StarGrid() {
  const N = 4;
  const [p, setP] = useState(0);
  const [k, setK] = useState(1);
  const q = PATTERNS[p];
  const all: [number, number][] = [];
  for (let i = 1; i <= N; i++) for (let j = 1; j <= q.cols(i, N); j++) all.push([i, j]);
  const at = all[k - 1];
  const val = p === 3 || p === 2 ? (p === 2 ? '"%d ", j' : '"%d ", i') : '"* "';
  return (
    <FigFrame caption="বাইরের লুপ সারি (i), ভেতরের লুপ ঘর (j)। একটি একটি করে ছাপিয়ে দেখো">
      <div className={wrap}>
        <Row>{PATTERNS.map((x, i) => <button key={x.t} type="button" aria-pressed={i === p} className={pick(i === p)} onClick={() => { setP(i); setK(1); }}>{x.t}</button>)}</Row>
        <pre className={cn(codeBox, "mt-3")}>{`for (i = 1; i <= n; i++) {\n    for (j = 1; ${q.in}; j++)\n        printf(${val});\n    printf("\\n");\n}`}</pre>
        <div className="mt-3 flex items-center justify-center gap-5">
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${N}, 2.5rem)` }} aria-live="polite">
            {Array.from({ length: N * N }, (_, c) => {
              const i = Math.floor(c / N) + 1;
              const j = (c % N) + 1;
              const n = all.findIndex(([x, y]) => x === i && y === j);
              const on = n >= 0 && n < k;
              return <span key={c} className={cn("grid size-10 place-items-center rounded-lg font-mono text-lg font-bold", on ? (n === k - 1 ? "bg-foreground text-background" : "bg-muted") : "border border-dashed border-border bg-card")}>{on ? q.ch(i, j) : ""}</span>;
            })}
          </div>
          <div className="font-mono text-lg font-bold"><p>i = {at[0]}</p><p>j = {at[1]}</p></div>
        </div>
        <div className="mt-3"><Row><button type="button" className={pick(true)} onClick={() => setK(k >= all.length ? 1 : k + 1)}>{k >= all.length ? "আবার" : "পরের ঘর"}</button><button type="button" className={pick(false)} onClick={() => setK(all.length)}>পুরোটা দেখাও</button></Row></div>
      </div>
    </FigFrame>
  );
}

const ARR = [4, 8, 15, 16, 23];
/** An array's cells: the index, the value and where each one sits in memory. */
export function ArrayCells() {
  const [i, setI] = useState(2);
  return (
    <FigFrame caption="int a[5] = {4, 8, 15, 16, 23}; একটি ঘরে চাপ দাও">
      <div className={wrap}>
        <div className="grid grid-cols-6 gap-1.5">
          {[...ARR, null].map((v, k) => (
            <button key={k} type="button" aria-pressed={k === i} onClick={() => setI(k)} className="flex flex-col items-center gap-1">
              <span className={cn("grid h-12 w-full place-items-center rounded-xl font-mono text-lg font-bold transition", v === null ? "border-2 border-dashed border-danger/50 text-danger" : k === i ? "bg-foreground text-background" : "bg-muted")}>{v ?? "✗"}</span>
              <span className="font-mono text-xs text-muted-foreground">a[{k}]</span>
            </button>
          ))}
        </div>
        <p className="mt-3 min-h-14 rounded-2xl bg-muted px-4 py-3 text-[15px] leading-relaxed" aria-live="polite">
          {i < 5 ? <>a[{i}] = <b>{ARR[i]}</b>। এটি <b>{bn(i + 1)} নম্বর</b> ঘর, কিন্তু সূচক {i}। ঠিকানা: 2000 + {i} × 4 = <b>{2000 + i * 4}</b></> : <>a[5] অ্যারের <b>বাইরে</b>! পাঁচটি ঘরের শেষটি a[4]।</>}
        </p>
      </div>
    </FigFrame>
  );
}

const MAT = [[5, 9, 2, 7], [1, 6, 8, 3], [4, 0, 11, 12]];
/** m[3][4]: tap a cell to read its row and column. */
export function MatrixCells() {
  const [[r, c], set] = useState<[number, number]>([1, 2]);
  const row = MAT[r].reduce((x, y) => x + y, 0);
  const col = MAT.reduce((x, y) => x + y[c], 0);
  return (
    <FigFrame caption="int m[3][4]: প্রথম সূচক সারি, দ্বিতীয়টি কলাম">
      <div className={wrap}>
        <div className="mx-auto grid w-fit grid-cols-[2.5rem_repeat(4,3.25rem)] gap-1.5">
          <span />{[0, 1, 2, 3].map((k) => <span key={k} className={cn("text-center font-mono text-xs", k === c ? "font-bold" : "text-muted-foreground")}>কলাম {k}</span>)}
          {MAT.map((line, i) => [
            <span key={`r${i}`} className={cn("self-center font-mono text-xs", i === r ? "font-bold" : "text-muted-foreground")}>সারি {i}</span>,
            ...line.map((v, j) => <button key={`${i}${j}`} type="button" aria-pressed={i === r && j === c} aria-label={`m[${i}][${j}]`} onClick={() => set([i, j])} className={cn("h-12 rounded-xl font-mono text-lg font-bold transition active:scale-95", i === r && j === c ? "bg-foreground text-background" : i === r || j === c ? "bg-success/20" : "bg-muted")}>{v}</button>),
          ])}
        </div>
        <p className="mt-3 text-center text-[15px]" aria-live="polite"><b className="font-mono">m[{r}][{c}] = {MAT[r][c]}</b><span className="text-muted-foreground"> · সারির যোগফল {row} · কলামের যোগফল {col}</span></p>
      </div>
    </FigFrame>
  );
}

/** A word as the computer keeps it: one char per cell, ASCII codes, and '\0' at the end. */
export function StringCells() {
  const [s, setS] = useState("Dhaka");
  return (
    <FigFrame caption="স্ট্রিং মানে char-এর অ্যারে, শেষে '\0'। নিজের নাম ইংরেজিতে লিখে দেখো">
      <div className={wrap}>
        <input value={s} maxLength={9} onChange={(e) => setS(e.target.value.replace(/[^\x20-\x7e]/g, ""))} aria-label="একটি শব্দ লেখো" className="h-12 w-full rounded-2xl border border-border bg-card px-4 font-mono text-base outline-none focus:border-foreground" />
        <div className="mt-3 flex flex-wrap justify-center gap-1.5" aria-live="polite">
          {[...s, "\0"].map((c, i) => (
            <span key={i} className="flex w-12 flex-col items-center">
              <span className="font-mono text-xs text-muted-foreground">[{i}]</span>
              <span className={cn(cell, "w-full", c === "\0" ? "bg-warning/25" : "bg-foreground text-background")}>{c === "\0" ? "\\0" : c === " " ? "␣" : c}</span>
              <span className="mt-0.5 font-mono text-xs text-muted-foreground">{c.charCodeAt(0)}</span>
            </span>
          ))}
        </div>
        <p className="mt-2 text-center text-[15px]">strlen = <b>{s.length}</b>, মেমোরি লাগে <b>{s.length + 1}</b> বাইট</p>
      </div>
    </FigFrame>
  );
}

/** main calls sum(3, 4): the arguments go in, the result comes back. */
export function FunctionCall() {
  const line = "font-mono text-[13px]";
  return (
    <FigFrame caption="ফাংশন কল: আর্গুমেন্ট ভেতরে যায়, return দিয়ে মান ফিরে আসে">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="ফাংশন কল">
        {marker("fc")}
        <rect x={30} y={8} width={300} height={100} rx={14} className="fill-card stroke-border" strokeWidth={1.6} />
        <text x={46} y={32} className={t13}>main()</text>
        <text x={46} y={60} className={cn("fill-foreground", line)}>int r = <tspan className="font-bold">sum(3, 4)</tspan>;</text>
        <text x={46} y={86} className={cn("fill-foreground", line)}>printf(&quot;%d&quot;, r);  <tspan className="fill-success font-bold">→ 7</tspan></text>
        <rect x={30} y={192} width={300} height={100} rx={14} className="fill-foreground" />
        <text x={46} y={216} className={cn("fill-background font-bold", line)}>int sum(int a, int b)</text>
        <text x={46} y={244} className={cn("fill-background", line)}>a = 3, b = 4</text>
        <text x={46} y={270} className={cn("fill-background font-bold", line)}>return a + b;</text>
        <path d="M110 108V190" className="stroke-foreground" strokeWidth={2} markerEnd="url(#fc)" />
        <path d="M250 192V110" className="stroke-success" strokeWidth={2} markerEnd="url(#fc)" />
        <text x={102} y={154} textAnchor="end" className={t13}>৩ ও ৪ যায়</text>
        <text x={260} y={154} className="fill-success text-[13px] font-bold">৭ ফেরে</text>
        <circle r={6} className="fill-warning"><animateMotion dur="4s" repeatCount="indefinite" path="M110 60V244H250V60" /></circle>
      </svg>
    </FigFrame>
  );
}

/** fact(4) calls itself down to the base case, then the answers come back up. */
export function CallStack() {
  const N = 4;
  const [k, setK] = useState(0);
  const last = 2 * N - 1;
  const f = (n: number): number => (n <= 1 ? 1 : n * f(n - 1));
  const depth = Math.min(k, N - 1);
  const back = Math.max(0, k - N + 1);
  return (
    <FigFrame caption="fact(4): নিজেকে ডাকতে ডাকতে fact(1)-এ থামে, তারপর উত্তর একে একে ফিরে আসে">
      <div className={wrap}>
        <ol className="flex flex-col gap-1.5" aria-live="polite">
          {Array.from({ length: N }, (_, i) => N - i).map((n, i) => {
            const open = i <= depth;
            const solved = open && k >= N && i >= N - back;
            return (
              <li key={n} style={{ marginInlineStart: `${i * 1.1}rem` }} className={cn("rounded-xl px-3.5 py-2.5 font-mono text-[14px] transition", solved ? "bg-success/20 font-bold" : open ? "bg-foreground text-background" : "bg-muted opacity-40")}>
                {!open ? `fact(${n})` : solved ? `fact(${n}) = ${n === 1 ? 1 : `${n} × ${f(n - 1)} = ${f(n)}`}` : n === 1 ? "fact(1): n <= 1, থামো" : `fact(${n}) = ${n} × fact(${n - 1})`}
              </li>
            );
          })}
        </ol>
        <div className="mt-3"><Row><button type="button" className={pick(true)} onClick={() => setK(k >= last ? 0 : k + 1)}>{k >= last ? "আবার" : k < N - 1 ? "আরও ভেতরে" : "উত্তর ফেরাও"}</button></Row></div>
      </div>
    </FigFrame>
  );
}

/** A class is the plan, objects are made from it: each with its own data, all with the same methods. */
export function OopObject() {
  const objs = [["রাফি", "৪.৮০"], ["মিতু", "৫.০০"], ["তানিয়া", "৪.৫০"]];
  return (
    <FigFrame caption="ক্লাস হলো নকশা, অবজেক্ট হলো সেই নকশায় তৈরি আলাদা আলাদা জিনিস">
      <svg viewBox="0 0 360 290" className={svg} role="img" aria-label="Student ক্লাস থেকে তিনটি অবজেক্ট">
        {marker("oo")}
        <rect x={90} y={8} width={180} height={122} rx={14} className="fill-foreground" />
        <text x={180} y={32} textAnchor="middle" className="fill-background text-[14px] font-bold">ক্লাস: Student</text>
        <path d="M104 42H256M104 84H256" className="stroke-background/30" />
        <text x={106} y={68} className="fill-background text-[13px]">ডেটা: নাম, জিপিএ</text>
        <text x={106} y={108} className="fill-background text-[13px]">কাজ: পড়ো(), দেখাও()</text>
        {objs.map(([n, g], i) => (
          <g key={n}>
            <path d={`M${130 + i * 50} 130L${62 + i * 118} 184`} className="stroke-foreground" strokeWidth={2} markerEnd="url(#oo)" />
            <rect x={8 + i * 118} y={188} width={108} height={92} rx={14} className="fill-card stroke-border" strokeWidth={1.6} />
            <text x={62 + i * 118} y={212} textAnchor="middle" className="fill-muted-foreground text-[13px]">অবজেক্ট {bn(i + 1)}</text>
            <text x={62 + i * 118} y={238} textAnchor="middle" className="fill-foreground text-[15px] font-bold">{n}</text>
            <text x={62 + i * 118} y={262} textAnchor="middle" className="fill-foreground text-[13px]">জিপিএ {g}</text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { FigFrame } from "./frame";

/* Chapter 4 figures: the web, HTML and CSS. Most can be tried by hand. */
export const svg = "mx-auto h-auto w-full max-w-lg select-none";
const box = "fill-card stroke-border";
export const t13 = "fill-foreground text-[13px] font-bold";
export const t11 = "fill-muted-foreground text-[11px]";
const mono = "rounded-xl bg-muted px-3.5 py-2.5 font-mono text-[13px] leading-relaxed";
export const pick = (on: boolean) => cn("inline-flex min-h-11 items-center justify-center rounded-2xl px-4 text-sm font-bold transition active:scale-95", on ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70");
export const bn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

export function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-center gap-2">{children}</div>;
}
/** − n + */
export function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const b = "grid size-11 place-items-center rounded-2xl bg-muted text-lg font-bold transition active:scale-95 disabled:opacity-40";
  return (
    <span className="inline-flex items-center gap-2 text-sm font-bold">
      <span className="font-mono">{label}</span>
      <button type="button" className={b} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`${label} কমাও`}>−</button>
      <span className="w-5 text-center font-mono text-base">{value}</span>
      <button type="button" className={b} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`${label} বাড়াও`}>+</button>
    </span>
  );
}

/** A browser asks, the server answers: how a page reaches the phone. */
export function PageJourney() {
  const go = "M 96 84 H 264";
  const back = "M 264 122 H 96";
  return (
    <FigFrame caption="ব্রাউজার অনুরোধ (request) পাঠায়, ওয়েব সার্ভার পাতাটি জবাবে (response) ফেরত দেয়">
      <svg viewBox="0 0 360 210" className={svg} role="img" aria-label="ব্রাউজার থেকে সার্ভারে অনুরোধ আর সার্ভার থেকে পাতা ফেরত">
        <rect x={24} y={36} width={72} height={132} rx={12} className={box} strokeWidth={2} />
        <rect x={31} y={48} width={58} height={102} rx={4} className="fill-muted" />
        <rect x={36} y={54} width={48} height={9} rx={4} className="fill-background" />
        <rect x={36} y={70} width={34} height={7} rx={3} className="fill-foreground" />
        {[84, 94, 104].map((y) => <rect key={y} x={36} y={y} width={y === 104 ? 30 : 48} height={4} rx={2} className="fill-muted-foreground/50" />)}
        <rect x={36} y={116} width={48} height={26} rx={4} className="fill-success/40" />
        <text x={60} y={190} textAnchor="middle" className={t13}>ব্রাউজার</text>
        <rect x={264} y={36} width={72} height={132} rx={12} className="fill-foreground" />
        {[50, 80, 110].map((y, i) => (
          <g key={y}>
            <rect x={273} y={y} width={54} height={22} rx={5} className="fill-background/15" />
            <circle cx={283} cy={y + 11} r={3.5} className="fill-success">
              <animate attributeName="opacity" values="1;0.2;1" dur="1.4s" begin={`-${i * 0.4}s`} repeatCount="indefinite" />
            </circle>
            <rect x={294} y={y + 8} width={26} height={5} rx={2} className="fill-background/50" />
          </g>
        ))}
        <text x={300} y={190} textAnchor="middle" className={t13}>ওয়েব সার্ভার</text>
        <text x={180} y={70} textAnchor="middle" className={t13}>১. অনুরোধ</text>
        <text x={180} y={146} textAnchor="middle" className={t13}>২. HTML পাতা</text>
        <path d={go} className="stroke-muted-foreground/50" strokeWidth={2} strokeDasharray="5 5" />
        <path d={back} className="stroke-muted-foreground/50" strokeWidth={2} strokeDasharray="5 5" />
        <circle r={7} className="fill-warning"><animateMotion dur="3s" begin="-0.6s" repeatCount="indefinite" path={go} keyPoints="0;1;1" keyTimes="0;0.45;1" calcMode="linear" /></circle>
        <g>
          <animateMotion dur="3s" begin="-0.6s" repeatCount="indefinite" path={back} keyPoints="0;0;1" keyTimes="0;0.5;1" calcMode="linear" />
          <rect x={-9} y={-11} width={18} height={22} rx={3} className="fill-success" />
          <path d="M-5 -4h10M-5 1h10M-5 6h6" className="stroke-background" strokeWidth={1.8} />
        </g>
      </svg>
    </FigFrame>
  );
}

type Part = { text: string; name: string; md: string };
const PARTS: Record<string, { caption: string; parts: Part[] }> = {
  url: {
    caption: "URL-এর প্রতিটি অংশে চাপ দিয়ে তার নাম ও কাজ দেখো",
    parts: [
      { text: "https://", name: "প্রটোকল (Protocol)", md: "কোন নিয়মে তথ্য আদান-প্রদান হবে। https হলে পথে তথ্য এনক্রিপ্ট করা থাকে।" },
      { text: "www.", name: "সাবডোমেইন / হোস্ট", md: "ডোমেইনের ভেতরে কোন সার্ভার বা অংশ। www মানে ওয়েব; অনেক সাইটে এটি না লিখলেও চলে।" },
      { text: "example.com", name: "ডোমেইন নেম (Domain name)", md: "সাইটের অনন্য নাম। .com অংশটি টপ লেভেল ডোমেইন।" },
      { text: "/class11/", name: "ডিরেক্টরি পাথ (Directory path)", md: "সার্ভারের কোন ফোল্ডারে পাতাটি আছে।" },
      { text: "ict.html", name: "ফাইলের নাম (File name)", md: "যে পাতাটি দেখতে চাও। না লিখলে সাধারণত index.html খোলে।" },
    ],
  },
  tag: {
    caption: "একটি এলিমেন্টের কোন অংশের কী নাম, চাপ দিয়ে দেখো",
    parts: [
      { text: "<a", name: "ট্যাগের নাম (Tag name)", md: "< চিহ্নের ঠিক পরে কোনো ফাঁকা না রেখে লেখা হয়। এখানে a মানে anchor, অর্থাৎ লিংক।" },
      { text: " href", name: "অ্যাট্রিবিউট (Attribute)", md: "ট্যাগের বাড়তি তথ্য। সবসময় শুরুর ট্যাগে বসে; নামের আগে একটি ফাঁকা লাগে।" },
      { text: '="ict.html"', name: "অ্যাট্রিবিউটের মান (Value)", md: "সমান চিহ্নের পরে উদ্ধৃতি চিহ্নের ভেতর লেখা হয়।" },
      { text: ">", name: "শুরুর ট্যাগ শেষ", md: "এখানে শুরুর ট্যাগ (opening tag) শেষ, এরপর বিষয়বস্তু শুরু।" },
      { text: "আইসিটি", name: "বিষয়বস্তু (Content)", md: "ব্রাউজারে এই অংশটিই দেখা যায়।" },
      { text: "</a>", name: "শেষের ট্যাগ (Closing tag)", md: "একই নাম, শুধু সামনে / চিহ্ন। শুরু থেকে এই পর্যন্ত পুরোটাই একটি এলিমেন্ট।" },
    ],
  },
  css: {
    caption: "CSS-এর একটি নিয়ম; প্রতিটি অংশে চাপ দাও",
    parts: [
      { text: "h1 ", name: "সিলেক্টর (Selector)", md: "কোন এলিমেন্টের চেহারা বদলাবে। এখানে পাতার সব h1।" },
      { text: "{ ", name: "ডিক্লারেশন ব্লক শুরু", md: "দ্বিতীয় বন্ধনীর ভেতরে সব নির্দেশ থাকে।" },
      { text: "color", name: "প্রপার্টি (Property)", md: "কোন বৈশিষ্ট্যটি বদলাবে: রং, আকার, ফাঁক ইত্যাদি।" },
      { text: ": ", name: "কোলন", md: "প্রপার্টি আর মানকে আলাদা করে। HTML-এর মতো = নয়।" },
      { text: "blue", name: "মান (Value)", md: "বৈশিষ্ট্যটির নতুন মান।" },
      { text: "; ", name: "সেমিকোলন", md: "একটি নির্দেশ শেষ; এরপর আরেকটি লেখা যায়।" },
      { text: "}", name: "ব্লক শেষ", md: "নিয়মটি এখানেই শেষ।" },
    ],
  },
};

/** One line of code or an address, cut into parts that explain themselves when tapped. */
export function TapParts({ kind }: { kind: keyof typeof PARTS }) {
  const { caption, parts } = PARTS[kind];
  const [i, setI] = useState(0);
  return (
    <FigFrame caption={caption}>
      <div className="mx-auto max-w-lg">
        <p className="flex flex-wrap items-center justify-center gap-1" dir="ltr">
          {parts.map((p, k) => (
            <button key={k} type="button" onClick={() => setI(k)} aria-pressed={k === i} className={cn("min-h-11 min-w-9 whitespace-pre rounded-xl px-2.5 font-mono text-[15px] font-bold transition active:scale-95", k === i ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
              {p.text.trim()}
            </button>
          ))}
        </p>
        <div className="mt-3 min-h-24 rounded-2xl border border-border bg-card p-4" aria-live="polite">
          <p className="font-bold">{parts[i].name}</p>
          <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{parts[i].md}</p>
        </div>
      </div>
    </FigFrame>
  );
}

/** Root → top level → second level → a site's own name. */
export function DomainTree() {
  const n = (x: number, y: number, t: string, tone = box, w = 58) => (
    <g key={t + x}>
      <rect x={x - w / 2} y={y - 14} width={w} height={28} rx={9} className={tone} strokeWidth={1.6} />
      <text x={x} y={y + 5} textAnchor="middle" className={cn("font-mono text-[12px] font-bold", tone.includes("fill-foreground") ? "fill-background" : "fill-foreground")}>{t}</text>
    </g>
  );
  const l = (x1: number, y1: number, x2: number, y2: number) => <path key={`${x1}${x2}${y2}`} d={`M${x1} ${y1 + 14} C${x1} ${y1 + 34} ${x2} ${y2 - 34} ${x2} ${y2 - 14}`} fill="none" className="stroke-muted-foreground/60" strokeWidth={1.8} />;
  return (
    <FigFrame caption="ডোমেইন নেমের ধাপ: ডান থেকে বাঁয়ে পড়লে ওপর থেকে নিচে নামা যায়। du.ac.bd মানে bd → ac → du" legend={[["bg-foreground", "রুট"], ["bg-warning", "টপ লেভেল"], ["bg-verified", "দ্বিতীয় লেভেল"], ["bg-success", "সাইটের নিজের নাম"]]}>
      <svg viewBox="0 0 360 250" className={svg} role="img" aria-label="ডোমেইন নেমের গাছ">
        {[l(180, 26, 50, 92), l(180, 26, 125, 92), l(180, 26, 200, 92), l(180, 26, 290, 92), l(50, 92, 50, 222), l(290, 92, 225, 158), l(290, 92, 315, 158), l(225, 158, 225, 222), l(315, 158, 315, 222)]}
        {n(180, 26, "রুট ( . )", "fill-foreground", 84)}
        {n(50, 92, ".com", "fill-warning-soft stroke-warning")}
        {n(125, 92, ".org", "fill-warning-soft stroke-warning")}
        {n(200, 92, ".edu", "fill-warning-soft stroke-warning")}
        {n(290, 92, ".bd", "fill-warning-soft stroke-warning")}
        {n(225, 158, ".ac", "fill-verified/15 stroke-verified")}
        {n(315, 158, ".gov", "fill-verified/15 stroke-verified")}
        {n(50, 222, "google", "fill-success-soft stroke-success", 66)}
        {n(225, 222, "du", "fill-success-soft stroke-success")}
        {n(315, 222, "bcc", "fill-success-soft stroke-success")}
      </svg>
    </FigFrame>
  );
}

/** The same address opened by two people: a static page stays, a dynamic one changes. */
export function StaticDynamic() {
  const [who, setWho] = useState(0);
  const users = [
    { n: "রাফি", r: "১০১", g: "A+" },
    { n: "মিতু", r: "১০২", g: "A" },
  ];
  const u = users[who];
  const page = "rounded-2xl border border-border bg-card p-4 text-center";
  return (
    <FigFrame caption="ব্যবহারকারী বদলাও: স্ট্যাটিক পাতা একই থাকে, ডাইনামিক পাতা ডেটাবেজ থেকে নতুন তথ্য এনে বদলে যায়">
      <Row>
        {users.map((x, i) => (
          <button key={x.n} type="button" onClick={() => setWho(i)} aria-pressed={who === i} className={pick(who === i)}>{x.n} লগইন করল</button>
        ))}
      </Row>
      <div className="mx-auto mt-3 grid max-w-xl gap-3 sm:grid-cols-2">
        <div className={page}>
          <p className="text-xs font-bold text-muted-foreground">স্ট্যাটিক: about.html</p>
          <p className="mt-2 text-lg font-bold">আমাদের কলেজ</p>
          <p className="text-sm">স্থাপিত ১৯৬৫। সবার জন্য একই লেখা।</p>
        </div>
        <div className={page}>
          <p className="text-xs font-bold text-muted-foreground">ডাইনামিক: result.php</p>
          <div key={who} className="motion-safe:animate-[pop-in_0.25s_ease-out]">
            <p className="mt-2 text-lg font-bold">স্বাগতম, {u.n}!</p>
            <p className="text-sm">রোল {u.r}, গ্রেড <b className="text-success">{u.g}</b></p>
          </div>
        </div>
      </div>
    </FigFrame>
  );
}

const STRUCT: { t: string; md: string; nodes: [number, number, string][]; edges: [number, number][]; walk: number[] }[] = [
  { t: "লিনিয়ার", md: "একটি পাতার পর আরেকটি। শুধু পরের বা আগের পাতায় যাওয়া যায়।", nodes: [[48, 100, "হোম"], [136, 100, "২"], [224, 100, "৩"], [312, 100, "৪"]], edges: [[0, 1], [1, 2], [2, 3]], walk: [0, 1, 2, 3, 2, 1, 0] },
  { t: "হায়ারার্কিক্যাল", md: "হোম থেকে বিভাগ, বিভাগ থেকে পাতা। গাছের ডালের মতো।", nodes: [[180, 30, "হোম"], [90, 100, "বিভাগ"], [270, 100, "বিভাগ"], [45, 170, "পাতা"], [135, 170, "পাতা"], [225, 170, "পাতা"], [315, 170, "পাতা"]], edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]], walk: [0, 1, 3, 1, 4, 1, 0, 2, 6, 2, 0] },
  { t: "নেটওয়ার্ক", md: "প্রতিটি পাতা থেকে অন্য সব পাতায় সরাসরি লিংক।", nodes: [[180, 26, "হোম"], [312, 90, "২"], [262, 174, "৩"], [98, 174, "৪"], [48, 90, "৫"]], edges: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]], walk: [0, 2, 4, 1, 3, 0] },
  { t: "কম্বিনেশন", md: "একাধিক কাঠামোর মিশ্রণ: এখানে ওপরে গাছ, নিচের তিন পাতা লিনিয়ার।", nodes: [[180, 30, "হোম"], [80, 100, "নোটিশ"], [270, 100, "কোর্স"], [60, 170, "পাতা"], [180, 170, "পাঠ ১"], [256, 170, "পাঠ ২"], [328, 170, "পাঠ ৩"]], edges: [[0, 1], [0, 2], [1, 3], [2, 4], [4, 5], [5, 6]], walk: [0, 2, 4, 5, 6, 5, 4, 2, 0, 1, 3, 1, 0] },
];

/** The four site structures, with a visitor walking the links. */
export function StructureMap() {
  const [k, setK] = useState(0);
  const s = STRUCT[k];
  const path = s.walk.map((i, j) => `${j ? "L" : "M"}${s.nodes[i][0]} ${s.nodes[i][1]}`).join(" ");
  return (
    <FigFrame caption="লাল বিন্দুটি একজন দর্শক; কোন কাঠামোতে কীভাবে এক পাতা থেকে অন্য পাতায় যায় দেখো">
      <Row>
        {STRUCT.map((x, i) => <button key={x.t} type="button" onClick={() => setK(i)} aria-pressed={k === i} className={pick(k === i)}>{x.t}</button>)}
      </Row>
      <svg viewBox="0 0 360 200" className={cn(svg, "mt-2")} role="img" aria-label={`${s.t} কাঠামো`}>
        {s.edges.map(([a, b]) => <line key={`${a}-${b}`} x1={s.nodes[a][0]} y1={s.nodes[a][1]} x2={s.nodes[b][0]} y2={s.nodes[b][1]} className="stroke-muted-foreground/50" strokeWidth={2} />)}
        {s.nodes.map(([x, y, t], i) => (
          <g key={i}>
            <rect x={x - 29} y={y - 17} width={58} height={34} rx={9} className={i ? box : "fill-foreground"} strokeWidth={2} />
            <text x={x} y={y + 5} textAnchor="middle" className={cn("text-[13px] font-bold", i ? "fill-foreground" : "fill-background")}>{t}</text>
          </g>
        ))}
        <circle key={k} r={7} className="fill-danger stroke-background" strokeWidth={2}><animateMotion dur={`${s.walk.length * 0.9}s`} begin="0s" repeatCount="indefinite" path={path} /></circle>
      </svg>
      <p className="mx-auto mt-1 max-w-lg text-center text-[15px]">{s.md}</p>
    </FigFrame>
  );
}

/** Tags close in the reverse order they open: boxes that fit, and boxes that cross. */
export function Nesting() {
  const [ok, setOk] = useState(true);
  return (
    <FigFrame caption="যে ট্যাগ পরে খোলা, সেটি আগে বন্ধ হয়; যেন বড় বাক্সের ভেতরে ছোট বাক্স">
      <Row>
        <button type="button" onClick={() => setOk(true)} aria-pressed={ok} className={pick(ok)}>সঠিক</button>
        <button type="button" onClick={() => setOk(false)} aria-pressed={!ok} className={pick(!ok)}>ভুল</button>
      </Row>
      <svg viewBox="0 0 360 130" className={cn(svg, "mt-2")} role="img" aria-label={ok ? "সঠিক নেস্টিং" : "ভুল নেস্টিং"}>
        <rect x={10} y={16} width={ok ? 340 : 236} height={66} rx={12} className="fill-verified/10 stroke-verified" strokeWidth={2.5} />
        <rect x={74} y={28} width={ok ? 212 : 276} height={ok ? 42 : 66} rx={10} className={ok ? "fill-success-soft stroke-success" : "fill-danger/10 stroke-danger"} strokeWidth={2.5} />
        {(ok ? [["<b>", 40], ["<i>", 104], ["লেখা", 180], ["</i>", 254], ["</b>", 318]] : [["<b>", 40], ["<i>", 104], ["লেখা", 160], ["</b>", 216], ["</i>", 306]]).map(([t, x]) => (
          <text key={t} x={x} y={ok ? 55 : 56} textAnchor="middle" className="fill-foreground font-mono text-[15px] font-bold">{t}</text>
        ))}
        <text x={180} y={118} textAnchor="middle" className={t13}>{ok ? "ভেতরের <i> আগে বন্ধ, পরে বাইরের <b>" : "<i> খোলা থাকতেই <b> বন্ধ, দুই বাক্স কেটে গেছে"}</text>
      </svg>
    </FigFrame>
  );
}

/** Red, green and blue from 0 to 255 make a colour and its hex code. */
export function ColorMixer() {
  const [c, setC] = useState([255, 99, 71]);
  const hex = c.map((v) => v.toString(16).toUpperCase().padStart(2, "0"));
  const code = `#${hex.join("")}`;
  const ready: [string, number[]][] = [["Red", [255, 0, 0]], ["Green", [0, 128, 0]], ["Yellow", [255, 255, 0]], ["Cyan", [0, 255, 255]], ["White", [255, 255, 255]], ["Black", [0, 0, 0]]];
  return (
    <FigFrame caption="তিন মৌলিক রং মিলিয়ে নতুন রং; প্রতিটি রঙের মান দুই অঙ্কের হেক্সাডেসিমালে লেখা হয়">
      <div className="mx-auto grid max-w-lg gap-4 sm:grid-cols-[10rem_1fr] sm:items-center">
        <div className="grid h-32 place-items-center rounded-2xl border border-border transition-colors sm:h-40" style={{ background: code }}>
          <span className="rounded-full bg-card px-3 py-1.5 font-mono text-base font-bold shadow-soft">{code}</span>
        </div>
        <div className="flex flex-col gap-3">
          {(["লাল (R)", "সবুজ (G)", "নীল (B)"] as const).map((l, i) => (
            <label key={l} className="grid grid-cols-[4.5rem_1fr_5rem] items-center gap-2 text-sm font-bold">
              {l}
              <input type="range" min={0} max={255} value={c[i]} onChange={(e) => setC((x) => x.map((v, j) => (j === i ? Number(e.target.value) : v)))} className="h-11 w-full accent-foreground" />
              <span className="text-right font-mono">{c[i]} = {hex[i]}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="mt-3">
        <Row>
          {ready.map(([n, v]) => (
            <button key={n} type="button" onClick={() => setC(v)} aria-pressed={v.join() === c.join()} className={cn(pick(v.join() === c.join()), "gap-2 font-mono")}>
              <span className="size-4 rounded-full border border-border" style={{ background: `rgb(${v.join(",")})` }} /> {n}
            </button>
          ))}
        </Row>
      </div>
    </FigFrame>
  );
}

const TREE: { path: string; depth: number; name: string; rel?: string; why?: string }[] = [
  { path: "", depth: 0, name: "site/" },
  { path: "index", depth: 1, name: "index.html", rel: "../index.html", why: "../ মানে এক ফোল্ডার ওপরে ওঠো; index.html সেখানেই আছে।" },
  { path: "class", depth: 1, name: "class/" },
  { path: "ict", depth: 2, name: "ict.html" },
  { path: "note", depth: 2, name: "note.html", rel: "note.html", why: "একই ফোল্ডারে, তাই শুধু ফাইলের নাম।" },
  { path: "pics", depth: 2, name: "pics/" },
  { path: "logo", depth: 3, name: "logo.png", rel: "pics/logo.png", why: "আগে নিচের ফোল্ডারের নাম, তারপর / দিয়ে ফাইল।" },
  { path: "exam", depth: 1, name: "exam/" },
  { path: "routine", depth: 2, name: "routine.html", rel: "../exam/routine.html", why: "আগে এক ধাপ ওপরে, তারপর exam ফোল্ডারে নামো।" },
];
/** From one file to another: the relative address. */
export function PathMap() {
  const [to, setTo] = useState("logo");
  const f = TREE.find((x) => x.path === to)!;
  return (
    <FigFrame caption="তুমি আছো ict.html-এ। অন্য কোনো ফাইলে চাপ দাও, সেখানে যাওয়ার আপেক্ষিক ঠিকানা দেখো">
      <div className="mx-auto grid max-w-xl gap-3 sm:grid-cols-2">
        <ul className="flex flex-col gap-1 font-mono text-sm">
          {TREE.map((x) => (
            <li key={x.path} style={{ paddingLeft: x.depth * 20 }}>
              {x.rel ? (
                <button type="button" onClick={() => setTo(x.path)} aria-pressed={to === x.path} className={cn("flex min-h-10 w-full items-center rounded-xl border px-3 text-left font-bold transition", to === x.path ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:bg-muted")}>{x.name}</button>
              ) : (
                <span className={cn("flex min-h-9 items-center px-3 font-bold", x.path === "ict" ? "rounded-xl bg-success-soft text-success" : "text-muted-foreground")}>{x.name}{x.path === "ict" && <span className="ml-2 font-sans text-xs">তুমি এখানে</span>}</span>
              )}
            </li>
          ))}
        </ul>
        <div className="self-center rounded-2xl border border-border bg-card p-4" aria-live="polite">
          <p className="text-xs font-bold text-muted-foreground">লিখতে হবে</p>
          <p className="mt-1 break-all font-mono text-base font-bold">{to === "logo" ? "src" : "href"}=&quot;{f.rel}&quot;</p>
          <p className="mt-2 text-[15px] text-muted-foreground">{f.why}</p>
        </div>
      </div>
    </FigFrame>
  );
}

/** One picture, three ways to give its size. */
export function ImgRatio() {
  const [k, setK] = useState(0);
  const o = [
    { t: "আসল", w: 160, h: 120, c: '<img src="flag.png">', s: "ছবির নিজের মাপেই দেখায়।" },
    { t: "শুধু width", w: 240, h: 180, c: '<img src="flag.png" width="240">', s: "উচ্চতা অনুপাতে নিজেই বাড়ে, ছবি বিকৃত হয় না।" },
    { t: "ভুল অনুপাত", w: 240, h: 80, c: '<img src="flag.png" width="240" height="80">', s: "দুটি মান আসল অনুপাতে নয়, তাই ছবি চেপে গেছে।" },
  ][k];
  return (
    <FigFrame caption="ছবির মূল মাপ ১৬০ × ১২০ পিক্সেল; মাপ দেওয়ার ধরন বদলে ফল দেখো">
      <Row>
        {["আসল", "শুধু width", "ভুল অনুপাত"].map((t, i) => <button key={t} type="button" onClick={() => setK(i)} aria-pressed={k === i} className={pick(k === i)}>{t}</button>)}
      </Row>
      <div className="mx-auto mt-3 grid h-48 max-w-sm place-items-center">
        <svg viewBox="0 0 160 120" preserveAspectRatio="none" style={{ width: o.w, height: o.h }} className="rounded-lg transition-all duration-300" role="img" aria-label="নমুনা ছবি">
          <rect width={160} height={120} className="fill-verified/20" />
          <circle cx={124} cy={30} r={14} className="fill-warning" />
          <path d="M0 96L46 44L84 86L110 62L160 104V120H0z" className="fill-success" />
          <circle cx={36} cy={96} r={9} className="fill-background" />
        </svg>
      </div>
      <p className={cn(mono, "mx-auto mt-2 max-w-lg break-all text-center")}>{o.c}</p>
      <p className="mt-2 text-center text-[15px]">{o.s}</p>
    </FigFrame>
  );
}

const roman = (n: number) => ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][n];
/** type and start of an ordered list, or the bullets of an unordered one. */
export function ListMaker() {
  const [type, setType] = useState("1");
  const [start, setStart] = useState(1);
  const ul = ["disc", "circle", "square"].includes(type);
  const mark = (n: number) => (type === "1" ? `${n}.` : type === "A" ? `${String.fromCharCode(64 + n)}.` : type === "a" ? `${String.fromCharCode(96 + n)}.` : type === "I" ? `${roman(n)}.` : type === "i" ? `${roman(n).toLowerCase()}.` : type === "disc" ? "●" : type === "circle" ? "○" : "■");
  return (
    <FigFrame caption="type আর start বদলাও; তালিকার চিহ্ন আর কোড একসঙ্গে বদলাবে">
      <Row>
        {["1", "A", "a", "I", "i", "disc", "circle", "square"].map((t) => <button key={t} type="button" onClick={() => setType(t)} aria-pressed={type === t} className={cn(pick(type === t), "font-mono")}>{t}</button>)}
      </Row>
      {!ul && <div className="mt-3"><Row><Stepper label="start" value={start} min={1} max={7} onChange={setStart} /></Row></div>}
      <div className="mx-auto mt-3 grid max-w-lg gap-3 sm:grid-cols-2">
        <pre className={cn(mono, "whitespace-pre-wrap")}>{`<${ul ? "ul" : "ol"} type="${type}"${!ul && start > 1 ? ` start="${start}"` : ""}>\n  <li>আম</li>\n  <li>কাঁঠাল</li>\n  <li>লিচু</li>\n</${ul ? "ul" : "ol"}>`}</pre>
        <ul className="self-center rounded-2xl border border-border bg-card p-4 text-lg">
          {["আম", "কাঁঠাল", "লিচু"].map((x, i) => <li key={x} className="flex gap-3"><span className="min-w-8 text-right font-mono">{mark(start + i)}</span> {x}</li>)}
        </ul>
      </div>
    </FigFrame>
  );
}

/** Rows and cells: how many <tr> and <td> a table needs. */
export function TableGrid() {
  const [r, setR] = useState(3);
  const [c, setC] = useState(3);
  const [hot, setHot] = useState(1);
  return (
    <FigFrame caption="একটি সারিতে চাপ দাও: সবুজ দাগের ভেতরের পুরোটা এক জোড়া <tr>…</tr>, আর প্রতিটি ঘর একেকটি <td>">
      <Row>
        <Stepper label="সারি" value={r} min={1} max={5} onChange={(n) => { setR(n); setHot((h) => Math.min(h, n - 1)); }} />
        <Stepper label="কলাম" value={c} min={1} max={4} onChange={setC} />
      </Row>
      <div className="mx-auto mt-3 flex max-w-lg flex-col gap-1.5">
        {Array.from({ length: r }, (_, i) => (
          <button key={i} type="button" onClick={() => setHot(i)} aria-pressed={hot === i} className={cn("flex items-center gap-1.5 rounded-xl border-2 p-1.5 transition", hot === i ? "border-success bg-success-soft" : "border-transparent")}>
            <span className="w-9 shrink-0 font-mono text-xs font-bold text-success">{hot === i ? "<tr>" : ""}</span>
            {Array.from({ length: c }, (_, j) => <span key={j} className={cn("flex-1 rounded-lg border border-border py-2 font-mono text-xs font-bold", i ? "bg-card" : "bg-foreground text-background")}>{i ? "<td>" : "<th>"}</span>)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-[15px]">
        {bn(r)}টি &lt;tr&gt; × প্রতিটিতে {bn(c)}টি ঘর = মোট <b>{bn(r * c)}টি ঘর</b>
      </p>
    </FigFrame>
  );
}

/** Stretch the first cell over columns and rows and see which cells must go. */
export function SpanMaker() {
  const [cs, setCs] = useState(2);
  const [rs, setRs] = useState(1);
  const attr = `${cs > 1 ? ` colspan="${cs}"` : ""}${rs > 1 ? ` rowspan="${rs}"` : ""}`;
  const row = (i: number) => {
    const n = i < rs ? 3 - cs : 3;
    return `  <tr>${i === 0 ? `<td${attr}>A</td>` : ""}${"<td></td>".repeat(n)}</tr>`;
  };
  return (
    <FigFrame caption="A ঘরটিকে বাড়াও: যে ঘরগুলোর জায়গা সে নেয়, সেগুলোর <td> কোড থেকে বাদ যায়">
      <Row>
        <Stepper label="colspan" value={cs} min={1} max={3} onChange={setCs} />
        <Stepper label="rowspan" value={rs} min={1} max={3} onChange={setRs} />
      </Row>
      <div className="mx-auto mt-3 grid max-w-xl gap-3 sm:grid-cols-2">
        <table className="h-44 w-full table-fixed border-collapse text-center">
          <tbody>
            {[0, 1, 2].map((i) => (
              <tr key={i}>
                {i === 0 && <td colSpan={cs} rowSpan={rs} className="border-2 border-foreground bg-success-soft text-xl font-bold text-success">A</td>}
                {Array.from({ length: i < rs ? 3 - cs : 3 }, (_, j) => <td key={j} className="border-2 border-foreground/40 bg-card">&nbsp;</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <pre className={cn(mono, "nd-scroll-thin overflow-x-auto text-[12px]")}>{`<table border="1">\n${[0, 1, 2].map(row).join("\n")}\n</table>`}</pre>
      </div>
    </FigFrame>
  );
}

/** The regions of an ordinary web page. */
export function PageLayout() {
  const P = [
    { k: "হেডার", t: "<header>", md: "সবার ওপরে লোগো ও সাইটের নাম। সব পাতায় একই রাখলে দর্শক বোঝে সে কোন সাইটে আছে।" },
    { k: "নেভিগেশন", t: "<nav>", md: "প্রধান পাতাগুলোর লিংক: হোম, বিভাগ, ফলাফল। হারিয়ে গেলেও এখান থেকে ফেরা যায়।" },
    { k: "মূল অংশ", t: "<main>", md: "যে তথ্যের জন্য দর্শক এসেছে। চোখ যেন প্রথমেই এখানে পড়ে।" },
    { k: "সাইডবার", t: "<aside>", md: "বাড়তি তথ্য: নোটিশ, দরকারি লিংক। ফোনে সাধারণত নিচে নেমে যায়।" },
    { k: "ফুটার", t: "<footer>", md: "সবার নিচে ঠিকানা, যোগাযোগ ও কপিরাইট।" },
  ];
  const [i, setI] = useState(0);
  const z = (k: number, cls: string) => (
    <button type="button" onClick={() => setI(k)} aria-pressed={i === k} className={cn("grid min-h-11 place-items-center rounded-xl border-2 text-sm font-bold transition", i === k ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:bg-muted", cls)}>{P[k].k}</button>
  );
  return (
    <FigFrame caption="একটি ওয়েবপেজের পরিচিত অংশগুলো; চাপ দিয়ে কোনটির কী কাজ দেখো">
      <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
        {z(0, "col-span-3 h-14")}
        {z(1, "col-span-3")}
        {z(2, "col-span-2 h-32")}
        {z(3, "h-32")}
        {z(4, "col-span-3")}
      </div>
      <div className="mx-auto mt-3 min-h-20 max-w-md rounded-2xl bg-muted p-4" aria-live="polite">
        <p className="font-bold">{P[i].k} <span className="font-mono text-sm text-muted-foreground">{P[i].t}</span></p>
        <p className="mt-1 text-[15px]">{P[i].md}</p>
      </div>
    </FigFrame>
  );
}

/** rows and cols of a frameset. */
export function FrameSplit() {
  const [k, setK] = useState(0);
  const o = [
    { t: "rows", c: '<frameset rows="30%,70%">\n  <frame src="top.html">\n  <frame src="main.html">\n</frameset>', b: [[0, 0, 100, 30, "top"], [0, 30, 100, 70, "main"]] },
    { t: "cols", c: '<frameset cols="30%,70%">\n  <frame src="menu.html">\n  <frame src="main.html">\n</frameset>', b: [[0, 0, 30, 100, "menu"], [30, 0, 70, 100, "main"]] },
    { t: "দুটোই", c: '<frameset rows="25%,75%">\n  <frame src="top.html">\n  <frameset cols="30%,70%">\n    <frame src="menu.html">\n    <frame src="main.html">\n  </frameset>\n</frameset>', b: [[0, 0, 100, 25, "top"], [0, 25, 30, 75, "menu"], [30, 25, 70, 75, "main"]] },
  ][k];
  return (
    <FigFrame caption="frameset জানালাকে কয়েক ভাগ করে; প্রতিটি ভাগে আলাদা HTML ফাইল খোলে">
      <Row>{["rows", "cols", "দুটোই"].map((t, i) => <button key={t} type="button" onClick={() => setK(i)} aria-pressed={k === i} className={pick(k === i)}>{t}</button>)}</Row>
      <div className="mx-auto mt-3 grid max-w-xl items-center gap-3 sm:grid-cols-2">
        <div className="relative h-44 overflow-hidden rounded-2xl border-2 border-foreground">
          {o.b.map(([x, y, w, h, t], i) => (
            <span key={`${k}${t}`} className={cn("absolute grid place-items-center border border-foreground/40 font-mono text-xs font-bold", ["bg-warning-soft", "bg-success-soft", "bg-verified/15"][i])} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}>{t}.html</span>
          ))}
        </div>
        <pre className={cn(mono, "nd-scroll-thin overflow-x-auto text-[12px]")}>{o.c}</pre>
      </div>
    </FigFrame>
  );
}

/** Files going up from a computer to the hosting server, then out to visitors. */
export function UploadFlow() {
  const up = "M 92 92 H 150";
  const out = ["M 214 78 L 282 44", "M 214 92 H 282", "M 214 106 L 282 142"];
  return (
    <FigFrame caption="নিজের কম্পিউটারের ফাইল FTP দিয়ে হোস্টিং সার্ভারে ওঠে; তারপর সারা পৃথিবী থেকে দেখা যায়">
      <svg viewBox="0 0 360 190" className={svg} role="img" aria-label="FTP দিয়ে ফাইল আপলোড">
        <rect x={12} y={58} width={80} height={54} rx={8} className={box} strokeWidth={2} />
        <rect x={20} y={66} width={64} height={38} rx={3} className="fill-muted" />
        <text x={52} y={90} textAnchor="middle" className="fill-foreground font-mono text-[11px] font-bold">.html</text>
        <path d="M4 120h96l-6 9H10z" className="fill-muted-foreground/50" />
        <text x={52} y={150} textAnchor="middle" className={t13}>তোমার পিসি</text>
        <rect x={150} y={44} width={64} height={96} rx={10} className="fill-foreground" />
        {[56, 82, 108].map((y) => <g key={y}><rect x={158} y={y} width={48} height={18} rx={4} className="fill-background/15" /><circle cx={166} cy={y + 9} r={3} className="fill-success" /></g>)}
        <text x={182} y={160} textAnchor="middle" className={t13}>হোস্টিং সার্ভার</text>
        <text x={121} y={80} textAnchor="middle" className={t13}>FTP</text>
        <path d={up} className="stroke-muted-foreground/60" strokeWidth={2} strokeDasharray="5 4" />
        {[0, 1].map((i) => <rect key={i} x={-6} y={-8} width={12} height={16} rx={2} className="fill-warning"><animateMotion dur="1.8s" begin={`-${i * 0.9}s`} repeatCount="indefinite" path={up} /></rect>)}
        {out.map((d, i) => (
          <g key={d}>
            <path d={d} className="stroke-muted-foreground/60" strokeWidth={2} strokeDasharray="5 4" />
            <circle r={5} className="fill-success"><animateMotion dur="2s" begin={`-${i * 0.6}s`} repeatCount="indefinite" path={d} /></circle>
            <rect x={286} y={[26, 72, 122][i]} width={26} height={40} rx={5} className={box} strokeWidth={2} />
            <rect x={290} y={[31, 77, 127][i]} width={18} height={27} rx={2} className="fill-success/40" />
          </g>
        ))}
        <text x={300} y={182} textAnchor="middle" className={t13}>দর্শক</text>
        <text x={121} y={112} textAnchor="middle" className={t11}>আপলোড</text>
      </svg>
    </FigFrame>
  );
}

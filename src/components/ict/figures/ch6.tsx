"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { bn, pick, Row, svg, t13 } from "./ch4";
import { FigFrame } from "./frame";

/* Chapter 6 figures: tables, keys, relations, SQL and data safety. Most can be tried by hand. */
const wrap = "mx-auto max-w-lg";
const panel = "rounded-2xl border border-border bg-card p-3.5";
const note = "mt-3 text-center text-[15px] leading-relaxed text-muted-foreground";
const code = "whitespace-pre-wrap rounded-2xl bg-muted p-3.5 font-mono text-[13.5px] leading-relaxed";
const mark = (id: string) => (
  <defs>
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" className="fill-foreground" />
    </marker>
  </defs>
);

type V = string | number | null;
/** A small data table; `on` paints a cell, `head` paints a column title. */
function Grid({ name, cols, rows, on, off, head, pk, fk }: { name?: string; cols: string[]; rows: V[][]; on?: (r: number, c: number) => boolean; off?: (r: number) => boolean; head?: (c: number) => boolean; pk?: number[]; fk?: number[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {name && <p className="bg-foreground px-3 py-1.5 font-mono text-[13px] font-bold text-background">{name}</p>}
      <table className="w-full text-[13.5px]">
        <thead>
          <tr>
            {cols.map((c, k) => (
              <th key={c} scope="col" className={cn("px-2 py-2 text-left font-mono text-[12.5px] transition", head?.(k) ? "bg-warning/25" : "bg-muted")}>
                {c}
                {pk?.includes(k) && <span className="ml-1 rounded bg-foreground px-1 text-[10px] text-background">PK</span>}
                {fk?.includes(k) && <span className="ml-1 rounded bg-success px-1 text-[10px] text-background">FK</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={cn("border-t border-border/70 transition", off?.(i) && "opacity-25")}>
              {r.map((v, k) => (
                <td key={k} className={cn("px-2 py-2 transition", typeof v === "number" && "font-mono", on?.(i, k) && "bg-success/20 font-bold")}>
                  {v === null ? <span className="font-mono text-muted-foreground">NULL</span> : v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const Tabs = ({ items, at, set }: { items: string[]; at: number; set: (k: number) => void }) => (
  <Row>
    {items.map((x, k) => (
      <button key={x} type="button" aria-pressed={k === at} className={pick(k === at)} onClick={() => set(k)}>
        {x}
      </button>
    ))}
  </Row>
);

const STUD: V[][] = [
  [101, "রাফি", "বিজ্ঞান", "5.00"],
  [102, "মিতু", "মানবিক", "4.75"],
  [103, "রহিম", "বিজ্ঞান", "4.50"],
];
const PARTS = [
  { t: "মান", md: "একটি ঘরের একটি মাত্র ডেটা, যেমন ‘মিতু’।" },
  { t: "ফিল্ড", md: "একটি কলাম। সবার একই ধরনের একটি বৈশিষ্ট্য, যেমন name।" },
  { t: "রেকর্ড", md: "একটি সারি। একজনের সব ফিল্ড মিলে একটি রেকর্ড।" },
  { t: "টেবিল", md: "একই ধরনের সব রেকর্ড একসঙ্গে।" },
];
/** A table's parts: value, field, record, the whole table. */
export function TableParts() {
  const [i, setI] = useState(1);
  return (
    <FigFrame caption="টেবিলের কোন অংশের কী নাম? একটি বেছে নাও">
      <div className={wrap}>
        <Tabs items={PARTS.map((p) => p.t)} at={i} set={setI} />
        <div className="mt-4">
          <Grid name="student" cols={["roll", "name", "group", "gpa"]} rows={STUD} pk={[0]} head={(c) => i === 3 || (i === 1 && c === 1)} on={(r, c) => i === 3 || (i === 0 ? r === 1 && c === 1 : i === 1 ? c === 1 : r === 1)} />
        </div>
        <p className={note} aria-live="polite"><b className="text-foreground">{PARTS[i].t}:</b> {PARTS[i].md}</p>
      </div>
    </FigFrame>
  );
}

/** Apps never touch the files; the DBMS stands between. */
export function DbmsMiddle() {
  const apps = ["ভর্তি", "ফলাফল", "বেতন"];
  return (
    <FigFrame caption="ব্যবহারকারীর অ্যাপ সরাসরি ডেটায় হাত দেয় না; মাঝখানে DBMS সব অনুরোধ সামলায়">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="অ্যাপ, DBMS ও ডেটাবেজ">
        {mark("dm")}
        {apps.map((a, i) => (
          <g key={a}>
            <rect x={12 + i * 116} y={10} width={104} height={44} rx={12} className="fill-card stroke-border" strokeWidth={1.6} />
            <text x={64 + i * 116} y={37} textAnchor="middle" className={t13}>{a} অ্যাপ</text>
            <path d={`M${64 + i * 116} 56L${120 + i * 60} 108`} className="stroke-foreground" strokeWidth={1.8} markerEnd="url(#dm)" markerStart="url(#dm)" />
          </g>
        ))}
        <rect x={40} y={112} width={280} height={76} rx={18} className="fill-foreground" />
        <text x={180} y={143} textAnchor="middle" className="fill-background text-[17px] font-bold">DBMS</text>
        <text x={180} y={168} textAnchor="middle" className="fill-background text-[13px]">অনুমতি দেখে, খোঁজে, রাখে, বদলায়</text>
        {["student", "result", "fee"].map((d, i) => (
          <g key={d}>
            <path d={`M${120 + i * 60} 190L${64 + i * 116} 226`} className="stroke-foreground" strokeWidth={1.8} markerEnd="url(#dm)" markerStart="url(#dm)" />
            <path d={`M${20 + i * 116} 240v36c0 7 20 12 44 12s44 -5 44 -12v-36`} className="fill-card stroke-foreground" strokeWidth={1.8} />
            <ellipse cx={64 + i * 116} cy={240} rx={44} ry={11} className="fill-success/25 stroke-foreground" strokeWidth={1.8} />
            <text x={64 + i * 116} y={271} textAnchor="middle" className="fill-foreground font-mono text-[14px] font-bold">{d}</text>
          </g>
        ))}
        <circle r={6} className="fill-warning"><animateMotion dur="3.2s" repeatCount="indefinite" path="M64 56L120 108L180 150L180 190L180 226L180 190L180 150L120 108L64 56" /></circle>
      </svg>
    </FigFrame>
  );
}

const TYPES = [
  { f: "নাম", eg: "রাফি", t: "Text", sql: "VARCHAR(50)", md: "অক্ষর, অঙ্ক, চিহ্ন সব চলে; সর্বোচ্চ ২৫৫টি।" },
  { f: "ফোন", eg: "01712-345678", t: "Text", sql: "VARCHAR(15)", md: "অঙ্ক হলেও হিসাব হয় না, আর শুরুর 0 রাখতে হয়। তাই Number নয়, Text।" },
  { f: "নম্বর", eg: "85", t: "Number", sql: "INTEGER", md: "যোগ, গড় করা যায়।" },
  { f: "জন্মতারিখ", eg: "12-05-2008", t: "Date/Time", sql: "DATE", md: "তারিখ ধরে সাজানো ও বয়স বের করা যায়; ৮ বাইট।" },
  { f: "ভর্তি ফি", eg: "৳ 2,500.00", t: "Currency", sql: "DECIMAL(10,2)", md: "টাকার অঙ্ক, নিখুঁত হিসাব; ৮ বাইট।" },
  { f: "পাস?", eg: "হ্যাঁ", t: "Yes/No", sql: "BOOLEAN", md: "দুটির একটি মান। লজিক্যাল বা বুলিয়ান ফিল্ডও বলে।" },
  { f: "ক্রমিক", eg: "1, 2, 3 …", t: "AutoNumber", sql: "AUTO_INCREMENT", md: "নিজে থেকেই এক করে বাড়ে, হাতে লিখতে হয় না।" },
  { f: "মন্তব্য", eg: "বিতর্কে ভালো, …", t: "Memo", sql: "TEXT", md: "লম্বা বর্ণনা; ২৫৫ অক্ষরের বেশি লাগলে।" },
  { f: "ছবি", eg: "photo.jpg", t: "OLE Object", sql: "BLOB", md: "ছবি বা অন্য প্রোগ্রামের ফাইল।" },
];
/** Which data type fits which field. */
export function TypePicker() {
  const [i, setI] = useState(1);
  const x = TYPES[i];
  return (
    <FigFrame caption="ভর্তি ফর্মের কোন ঘরে কোন ডেটা টাইপ? ফিল্ডে চাপ দাও">
      <div className={wrap}>
        <Tabs items={TYPES.map((t) => t.f)} at={i} set={setI} />
        <div className={cn(panel, "mt-4")} aria-live="polite">
          <div className="grid grid-cols-2 gap-2 text-center">
            <p className="rounded-xl bg-muted px-2 py-3"><span className="block text-xs text-muted-foreground">মান</span><b className="text-[15px]">{x.eg}</b></p>
            <p className="rounded-xl bg-foreground px-2 py-3 text-background"><span className="block text-xs opacity-70">টাইপ</span><b className="text-[15px]">{x.t}</b></p>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed">{x.md}</p>
          <p className="mt-1.5 text-sm text-muted-foreground">SQL-এ: <span className="font-mono font-bold text-foreground">{x.sql}</span></p>
        </div>
      </div>
    </FigFrame>
  );
}

const RES_COLS = ["roll", "name", "subject", "marks"];
const RES: V[][] = [
  [101, "রাফি", "ICT", 85],
  [101, "রাফি", "বাংলা", 72],
  [102, "মিতু", "ICT", 85],
  [103, "রাফি", "ICT", 60],
];
/** Choose fields; the table says at once whether they can tell every row apart. */
export function KeyFinder() {
  const [on, setOn] = useState<number[]>([0]);
  const val = (r: V[]) => on.map((c) => r[c]).join("|");
  const twin = (r: number) => on.length > 0 && RES.some((x, k) => k !== r && val(x) === val(RES[r]));
  const ok = on.length > 0 && !RES.some((_, r) => twin(r));
  const least = ok && !(on.length > 1 && on.some((c) => new Set(RES.map((r) => on.filter((k) => k !== c).map((k) => r[k]).join("|"))).size === RES.length));
  return (
    <FigFrame caption="কোন ফিল্ড (বা কোন কয়টি মিলে) প্রতিটি সারি আলাদা করে চেনায়? নিজে বেছে পরীক্ষা করো">
      <div className={wrap}>
        <Row>
          {RES_COLS.map((c, k) => (
            <button key={c} type="button" aria-pressed={on.includes(k)} className={cn(pick(on.includes(k)), "font-mono")} onClick={() => setOn((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k].sort()))}>
              {c}
            </button>
          ))}
        </Row>
        <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-[13.5px]">
            <thead><tr>{RES_COLS.map((c, k) => <th key={c} scope="col" className={cn("px-2 py-2 text-left font-mono text-[12.5px]", on.includes(k) ? "bg-foreground text-background" : "bg-muted")}>{c}</th>)}</tr></thead>
            <tbody>
              {RES.map((r, i) => (
                <tr key={i} className="border-t border-border/70">
                  {r.map((v, k) => <td key={k} className={cn("px-2 py-2 transition", on.includes(k) && (twin(i) ? "bg-danger/15 font-bold text-danger" : "bg-success/20 font-bold"))}>{v}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={cn(note, "min-h-12")} aria-live="polite">
          {!on.length ? "অন্তত একটি ফিল্ড বেছে নাও।" : !ok ? <><b className="text-danger">চলবে না।</b> লাল সারিগুলোর মান একই, আলাদা করা গেল না।</> : least ? <><b className="text-success">প্রাইমারি কী হতে পারে!</b> {on.length > 1 ? "দুই ফিল্ড মিলে, তাই এটি কম্পোজিট কী।" : ""}</> : <><b className="text-foreground">আলাদা হলো, তবে বাড়তি ফিল্ড আছে।</b> একটি বাদ দিয়ে দেখো।</>}
        </p>
      </div>
    </FigFrame>
  );
}

type Rel = { t: string; l: string; r: string; left: string[]; right: string[]; e: [number, number][]; md: string };
const RELS: Rel[] = [
  { t: "1 : 1", l: "নাগরিক", r: "NID", left: ["রাফি", "মিতু", "রহিম"], right: ["১২৩", "৪৫৬", "৭৮৯"], e: [[0, 0], [1, 1], [2, 2]], md: "এক পাশের একটির সঙ্গে অন্য পাশের ঠিক একটি।" },
  { t: "1 : n", l: "শ্রেণিশিক্ষক", r: "শিক্ষার্থী", left: ["করিম স্যার", "লিপি ম্যাম"], right: ["রাফি", "মিতু", "রহিম", "সাদিয়া"], e: [[0, 0], [0, 1], [0, 2], [1, 3]], md: "একজন শিক্ষকের অনেক শিক্ষার্থী, কিন্তু প্রতি শিক্ষার্থীর শিক্ষক একজনই।" },
  { t: "m : n", l: "শিক্ষার্থী", r: "বিষয়", left: ["রাফি", "মিতু", "রহিম"], right: ["বাংলা", "ইংরেজি", "আইসিটি"], e: [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2], [2, 2]], md: "একজনের অনেক বিষয়, আবার এক বিষয়ে অনেকজন।" },
];
/** One-to-one, one-to-many, many-to-many, drawn record to record. */
export function RelationKinds() {
  const [i, setI] = useState(1);
  const [hot, setHot] = useState<number | null>(null);
  const x = RELS[i];
  const y = (n: number, k: number) => 62 + ((k + 0.5) * 196) / n;
  return (
    <FigFrame caption="তিন রকম সম্পর্ক। বাঁ পাশের কারও ওপর চাপ দিয়ে তার দাগগুলো দেখো">
      <div className={wrap}>
        <Tabs items={RELS.map((r) => r.t)} at={i} set={(k) => (setI(k), setHot(null))} />
        <svg viewBox="0 0 360 270" className={cn(svg, "mt-3")} role="img" aria-label={`${x.t} সম্পর্ক`}>
          <text x={66} y={30} textAnchor="middle" className={t13}>{x.l}</text>
          <text x={294} y={30} textAnchor="middle" className={t13}>{x.r}</text>
          <path d="M8 42H124M236 42H352" className="stroke-border" strokeWidth={2} />
          {x.e.map(([a, b]) => <path key={`${a}-${b}`} d={`M126 ${y(x.left.length, a)}C180 ${y(x.left.length, a)} 180 ${y(x.right.length, b)} 234 ${y(x.right.length, b)}`} fill="none" className={cn("transition", hot === null || hot === a ? "stroke-foreground" : "stroke-border")} strokeWidth={hot === a ? 3.4 : 2} />)}
          {x.left.map((s, k) => (
            <g key={s} role="button" tabIndex={0} aria-label={s} onClick={() => setHot(hot === k ? null : k)} onKeyDown={(e) => e.key === "Enter" && setHot(hot === k ? null : k)} className="cursor-pointer outline-none">
              <rect x={6} y={y(x.left.length, k) - 22} width={120} height={44} rx={12} className={hot === k ? "fill-foreground" : "fill-card stroke-foreground"} strokeWidth={1.8} />
              <text x={66} y={y(x.left.length, k) + 5} textAnchor="middle" className={cn("text-[14px] font-bold", hot === k ? "fill-background" : "fill-foreground")}>{s}</text>
            </g>
          ))}
          {x.right.map((s, k) => {
            const lit = hot !== null && x.e.some(([a, b]) => a === hot && b === k);
            return (
              <g key={s}>
                <rect x={234} y={y(x.right.length, k) - 19} width={120} height={38} rx={12} className={lit ? "fill-success/30 stroke-success" : "fill-muted stroke-border"} strokeWidth={1.8} />
                <text x={294} y={y(x.right.length, k) + 5} textAnchor="middle" className="fill-foreground text-[14px] font-bold">{s}</text>
              </g>
            );
          })}
        </svg>
        <p className={note} aria-live="polite">{x.md}</p>
      </div>
    </FigFrame>
  );
}

const JS = [[501, "রাফি"], [502, "মিতু"], [503, "রহিম"]] as const;
const JC = [[101, "বাংলা"], [107, "ইংরেজি"], [275, "আইসিটি"]] as const;
const J: [number, number][] = [[501, 101], [501, 275], [502, 101], [502, 107], [502, 275], [503, 275]];
/** How a junction table splits a many-to-many relation into two one-to-many ones. */
export function JunctionTable() {
  const [s, setS] = useState<number>(502);
  return (
    <FigFrame caption="বহু-বহু সম্পর্ক রাখতে মাঝে একটি জাংশন টেবিল লাগে; সে শুধু দুই পাশের কী জোড়ায় জোড়ায় রাখে">
      <div className={wrap}>
        <Tabs items={JS.map((x) => x[1])} at={JS.findIndex((x) => x[0] === s)} set={(k) => setS(JS[k][0])} />
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Grid name="student" cols={["roll", "name"]} pk={[0]} rows={JS.map((x) => [...x])} on={(r) => JS[r][0] === s} />
          <Grid name="subject" cols={["code", "title"]} pk={[0]} rows={JC.map((x) => [...x])} on={(r) => J.some(([a, b]) => a === s && b === JC[r][0])} />
        </div>
        <p className="my-1.5 text-center text-sm font-bold text-muted-foreground" aria-hidden>↓ দুই কী মিলে ↓</p>
        <div className="mx-auto max-w-60"><Grid name="enroll (জাংশন)" cols={["roll", "code"]} fk={[0, 1]} rows={J} on={(r) => J[r][0] === s} /></div>
        <p className={note} aria-live="polite">{JS.find((x) => x[0] === s)![1]}-র বিষয় {bn(J.filter((x) => x[0] === s).length)}টি, তাই জাংশনে সারিও {bn(J.filter((x) => x[0] === s).length)}টি।</p>
      </div>
    </FigFrame>
  );
}

/** Entity (box), attribute (oval), relationship (diamond). */
export function ErDiagram() {
  const oval = (x: number, y: number, s: string, key?: boolean) => (
    <g>
      <ellipse cx={x} cy={y} rx={48} ry={19} className="fill-card stroke-foreground" strokeWidth={1.6} />
      <text x={x} y={y + 5} textAnchor="middle" className={cn("fill-foreground font-mono text-[13.5px]", key && "font-bold underline")}>{s}</text>
    </g>
  );
  return (
    <FigFrame caption="ER ডায়াগ্রাম: আয়তক্ষেত্র = এনটিটি, ডিম্বাকৃতি = অ্যাট্রিবিউট, রম্বস = সম্পর্ক। দাগ দেওয়াটি প্রাইমারি কী">
      <svg viewBox="0 0 360 400" className={svg} role="img" aria-label="বিভাগ ও শিক্ষার্থীর ER ডায়াগ্রাম">
        <path d="M72 28L150 82M180 38V82M288 28L210 82" className="stroke-foreground" strokeWidth={1.6} transform="translate(0 0)" />
        <path d="M180 122V166M180 236V278M72 372L150 318M180 362V318M288 372L210 318" className="stroke-foreground" strokeWidth={1.6} />
        {oval(64, 24, "id", true)}
        {oval(180, 24, "name")}
        {oval(296, 24, "building")}
        <rect x={110} y={82} width={140} height={40} rx={6} className="fill-foreground" />
        <text x={180} y={108} textAnchor="middle" className="fill-background text-[15px] font-bold">বিভাগ</text>
        <path d="M180 164L256 201L180 238L104 201Z" className="fill-success/25 stroke-foreground" strokeWidth={1.8} />
        <text x={180} y={206} textAnchor="middle" className="fill-foreground text-[14px] font-bold">পড়ে</text>
        <text x={192} y={150} className="fill-foreground font-mono text-[16px] font-bold">1</text>
        <text x={192} y={264} className="fill-foreground font-mono text-[16px] font-bold">n</text>
        <rect x={110} y={278} width={140} height={40} rx={6} className="fill-foreground" />
        <text x={180} y={304} textAnchor="middle" className="fill-background text-[15px] font-bold">শিক্ষার্থী</text>
        {oval(64, 376, "roll", true)}
        {oval(180, 376, "name")}
        {oval(296, 376, "marks")}
      </svg>
    </FigFrame>
  );
}

const QROWS: V[][] = [["রিয়া", "A", 92], ["সাকিব", "B", 68], ["তানিয়া", "B", 85], ["আরিফ", "A", 74], ["নাবিলা", "A", 88]];
const QSTEP = [
  { k: "FROM", md: "প্রথমে টেবিলটি আনা হয়, সব সারি-কলামসহ।" },
  { k: "WHERE", md: "প্রতিটি সারিতে শর্ত মেলানো হয়। না মিললে বাদ।" },
  { k: "SELECT", md: "বাকি সারিগুলো থেকে শুধু চাওয়া কলাম থাকে।" },
  { k: "ORDER BY", md: "সবশেষে নম্বর ধরে বড় থেকে ছোট সাজানো হয়।" },
];
/** The order in which a SELECT is worked out. */
export function QuerySteps() {
  const [i, setI] = useState(0);
  const lines: [string, string, number][] = [["SELECT", "name, marks", 2], ["FROM", "student", 0], ["WHERE", "marks >= 80", 1], ["ORDER BY", "marks DESC;", 3]];
  let rows = QROWS;
  if (i >= 1) rows = rows.filter((r) => Number(r[2]) >= 80 || i === 1);
  if (i >= 3) rows = [...rows].sort((a, b) => Number(b[2]) - Number(a[2]));
  const cols = i >= 2 ? [0, 2] : [0, 1, 2];
  return (
    <FigFrame caption="কোয়েরি লেখা হয় এক ক্রমে, কাজ হয় আরেক ক্রমে। ‘পরের ধাপ’ চাপতে থাকো">
      <div className={wrap}>
        <pre className={code}>
          {lines.map(([k, v, at]) => (
            <span key={k} className={cn("block rounded-lg px-2 py-0.5 transition", at === i ? "bg-foreground text-background" : at > i && "opacity-40")}><b>{k}</b> {v}</span>
          ))}
        </pre>
        <div className="mt-3"><Grid cols={cols.map((c) => ["name", "section", "marks"][c])} rows={rows.map((r) => cols.map((c) => r[c]))} off={(r) => i === 1 && Number(rows[r][2]) < 80} on={(r, c) => i === 1 && c === 2 && Number(rows[r][2]) >= 80} /></div>
        <p className={cn(note, "min-h-12")} aria-live="polite"><b className="text-foreground">{bn(i + 1)}. {QSTEP[i].k}:</b> {QSTEP[i].md}</p>
        <div className="mt-2 flex justify-center"><button type="button" className={pick(true)} onClick={() => setI((i + 1) % 4)}>{i === 3 ? "আবার শুরু" : "পরের ধাপ"}</button></div>
      </div>
    </FigFrame>
  );
}

const CONDS: { sql: string; ok: (m: number, s: string) => boolean }[] = [
  { sql: "marks >= 85", ok: (m) => m >= 85 },
  { sql: "section = 'A' AND marks >= 85", ok: (m, s) => s === "A" && m >= 85 },
  { sql: "section = 'A' OR marks >= 85", ok: (m, s) => s === "A" || m >= 85 },
  { sql: "NOT section = 'A'", ok: (_, s) => s !== "A" },
  { sql: "marks BETWEEN 68 AND 85", ok: (m) => m >= 68 && m <= 85 },
];
/** Which rows pass which WHERE. */
export function WhereTry() {
  const [i, setI] = useState(1);
  const pass = (r: number) => CONDS[i].ok(Number(QROWS[r][2]), String(QROWS[r][1]));
  return (
    <FigFrame caption="শর্ত বদলালে কোন কোন সারি টেকে? AND আর OR-এর তফাত খেয়াল করো">
      <div className={wrap}>
        <div className="grid gap-1.5">
          {CONDS.map((c, k) => (
            <button key={c.sql} type="button" aria-pressed={k === i} onClick={() => setI(k)} className={cn("min-h-11 rounded-2xl px-3.5 text-left font-mono text-[13px] font-bold transition active:scale-[.98]", k === i ? "bg-foreground text-background" : "bg-muted")}>WHERE {c.sql}</button>
          ))}
        </div>
        <div className="mt-3"><Grid cols={["name", "section", "marks"]} rows={QROWS} off={(r) => !pass(r)} on={(r) => pass(r)} /></div>
        <p className={note} aria-live="polite">{bn(QROWS.length)}টির মধ্যে {bn(QROWS.filter((_, r) => pass(r)).length)}টি সারি এল।</p>
      </div>
    </FigFrame>
  );
}

const NAMES = ["Rafi", "Karim", "Rumana", "Rahim", "Mitu", "Nusrat"];
const LIKES = [["R%", "R দিয়ে শুরু"], ["%m", "m দিয়ে শেষ"], ["%u%", "যেকোনো জায়গায় u আছে"], ["____", "ঠিক চার অক্ষর"], ["_a%", "দ্বিতীয় অক্ষর a"]];
const like = (p: string, s: string) => new RegExp(`^${p.replace(/%/g, ".*").replace(/_/g, ".")}$`, "i").test(s);
/** LIKE patterns against a list of names. */
export function LikeTry() {
  const [p, setP] = useState("R%");
  const named = LIKES.find((x) => x[0] === p);
  return (
    <FigFrame caption="% মানে যেকোনো কয়টি অক্ষর (শূন্যটিও), _ মানে ঠিক একটি অক্ষর">
      <div className={wrap}>
        <Row>{LIKES.map(([x]) => <button key={x} type="button" aria-pressed={x === p} className={cn(pick(x === p), "font-mono")} onClick={() => setP(x)}>{x}</button>)}</Row>
        <label className="mt-3 flex items-center gap-2 rounded-2xl bg-muted px-3.5 font-mono text-[14px]">
          <span className="shrink-0">name LIKE</span>
          <input value={p} onChange={(e) => setP(e.target.value.replace(/[^A-Za-z%_]/g, "").slice(0, 10))} aria-label="নমুনা" className="h-12 min-w-0 flex-1 bg-transparent font-bold outline-none" />
        </label>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {NAMES.map((n) => <span key={n} className={cn("rounded-xl px-2 py-2.5 text-center font-mono text-[14px] font-bold transition", like(p, n) ? "bg-success/20" : "bg-muted text-muted-foreground/60")}>{n}</span>)}
        </div>
        <p className={note} aria-live="polite">{named ? `${named[1]}: ` : ""}{bn(NAMES.filter((n) => like(p, n)).length)}টি নাম মিলল।</p>
      </div>
    </FigFrame>
  );
}

const AGG: { t: string; f: (n: number[]) => number }[] = [
  { t: "COUNT(*)", f: (n) => n.length },
  { t: "SUM(marks)", f: (n) => n.reduce((a, b) => a + b, 0) },
  { t: "AVG(marks)", f: (n) => Math.round((n.reduce((a, b) => a + b, 0) / n.length) * 100) / 100 },
  { t: "MAX(marks)", f: (n) => Math.max(...n) },
  { t: "MIN(marks)", f: (n) => Math.min(...n) },
];
/** GROUP BY sorts rows into piles; an aggregate makes one number from each pile. */
export function GroupPiles() {
  const [grouped, setGrouped] = useState(true);
  const [a, setA] = useState(2);
  const piles: [string, V[][]][] = grouped ? ["A", "B"].map((s) => [`section ${s}`, QROWS.filter((r) => r[1] === s)]) : [["পুরো টেবিল", QROWS]];
  return (
    <FigFrame caption="GROUP BY সারিগুলোকে দলে ভাগ করে; ফাংশন প্রতি দলের জন্য একটি করে সংখ্যা দেয়">
      <div className={wrap}>
        <Row>{AGG.map((x, k) => <button key={x.t} type="button" aria-pressed={k === a} className={cn(pick(k === a), "px-3 font-mono text-[13px]")} onClick={() => setA(k)}>{x.t}</button>)}</Row>
        <div className="mt-2 flex justify-center"><button type="button" aria-pressed={grouped} className={cn(pick(grouped), "font-mono text-[13px]")} onClick={() => setGrouped(!grouped)}>GROUP BY section</button></div>
        <div className={cn("mt-4 grid gap-2", grouped ? "grid-cols-2" : "mx-auto max-w-60")}>
          {piles.map(([t, rows]) => (
            <div key={t} className={cn(panel, "flex flex-col p-3")}>
              <p className="mb-2 text-center text-sm font-bold">{t}</p>
              {rows.map((r) => <p key={String(r[0])} className="mb-1 flex justify-between rounded-lg bg-muted px-2.5 py-1.5 text-[13.5px]"><span>{r[0]}</span><b className="font-mono">{r[2]}</b></p>)}
              <p className="mt-auto rounded-xl bg-foreground py-2.5 text-center font-mono text-lg font-bold text-background" aria-live="polite">{AGG[a].f(rows.map((r) => Number(r[2])))}</p>
            </div>
          ))}
        </div>
      </div>
    </FigFrame>
  );
}

const JL: V[][] = [[101, "রাফি", 1], [102, "মিতু", 2], [103, "রহিম", 1], [104, "সাদিয়া", null]];
const JR: V[][] = [[1, "বিজ্ঞান"], [2, "মানবিক"], [3, "ব্যবসায়"]];
/** JOIN: rows with the same key value meet. */
export function JoinMatch() {
  const [left, setLeft] = useState(false);
  const [hot, setHot] = useState(0);
  const out = JL.flatMap((s, i) => {
    const d = JR.find((x) => x[0] === s[2]);
    return d || left ? [{ i, row: [s[1], d ? d[1] : null] as V[] }] : [];
  });
  const h = out[Math.min(hot, out.length - 1)];
  return (
    <FigFrame caption="JOIN: ফরেন কী আর প্রাইমারি কী মিললে দুই টেবিলের সারি জুড়ে এক সারি হয়">
      <div className={wrap}>
        <Tabs items={["JOIN", "LEFT JOIN"]} at={left ? 1 : 0} set={(k) => (setLeft(k === 1), setHot(0))} />
        <div className="mt-4 grid grid-cols-[3fr_2fr] items-start gap-2">
          <Grid name="student" cols={["roll", "name", "d_id"]} fk={[2]} rows={JL} on={(r) => r === h.i} off={(r) => !left && JL[r][2] === null} />
          <Grid name="dept" cols={["id", "name"]} pk={[0]} rows={JR} on={(r) => JR[r][0] === JL[h.i][2]} />
        </div>
        <p className="my-2 text-center font-mono text-[13px] font-bold text-muted-foreground">student.d_id = dept.id</p>
        <div className="grid gap-1.5">
          {out.map((o, k) => (
            <button key={k} type="button" aria-pressed={k === hot} onClick={() => setHot(k)} className={cn("flex min-h-11 items-center justify-between rounded-xl px-3.5 text-[14px] font-bold transition", o === h ? "bg-foreground text-background" : "bg-muted")}>
              <span>{o.row[0]}</span><span className={cn(o.row[1] === null && "font-mono opacity-70")}>{o.row[1] ?? "NULL"}</span>
            </button>
          ))}
        </div>
        <p className={note} aria-live="polite">{left ? "LEFT JOIN বাঁ টেবিলের সবাইকে রাখে; মিল না থাকলে NULL।" : "সাদিয়ার বিভাগ দেওয়া নেই, তাই সে ফলাফলে আসেনি।"}</p>
      </div>
    </FigFrame>
  );
}

const IDX = ["Karim", "Zamil", "Radia", "Nizam", "Alvi", "Suman", "Babu"];
/** Finding a name row by row, or through a sorted index. */
export function IndexFinder() {
  const [who, setWho] = useState("Suman");
  const [on, setOn] = useState(true);
  const sorted = IDX.map((n, i) => ({ n, i })).sort((a, b) => a.n.localeCompare(b.n));
  const seen: number[] = [];
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    seen.push(m);
    if (sorted[m].n === who) break;
    if (sorted[m].n < who) lo = m + 1;
    else hi = m - 1;
  }
  const at = IDX.indexOf(who);
  const looks = on ? seen.length : at + 1;
  const item = (n: string, no: string, hit: boolean, step: number) => (
    <li key={n} className={cn("flex items-center gap-2 rounded-xl px-2.5 py-2 text-[13.5px] transition", hit ? "bg-success/25 font-bold" : step ? "bg-warning/25" : "bg-muted")}>
      <span className="w-4 font-mono text-xs text-muted-foreground">{no}</span>
      <span className="flex-1 font-mono font-bold">{n}</span>
      {step > 0 && <span className="grid size-5 place-items-center rounded-full bg-foreground text-[11px] font-bold text-background">{bn(step)}</span>}
    </li>
  );
  return (
    <FigFrame caption="মূল টেবিল নড়ে না; ইনডেক্সে নাম সাজানো আর পাশে সারির নম্বর। কালো গোল = কততম বারে দেখা হলো">
      <div className={wrap}>
        <Row>{["Suman", "Babu", "Karim"].map((n) => <button key={n} type="button" aria-pressed={n === who} className={cn(pick(n === who), "font-mono")} onClick={() => setWho(n)}>{n}</button>)}</Row>
        <div className="mt-2"><Tabs items={["ইনডেক্স ছাড়া", "ইনডেক্স দিয়ে"]} at={on ? 1 : 0} set={(k) => setOn(k === 1)} /></div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className={cn("transition", !on && "opacity-30")}>
            <p className="mb-1.5 text-center text-[13px] font-bold">ইনডেক্স</p>
            <ol className="grid gap-1">{sorted.map((x, k) => item(x.n, `→${x.i + 1}`, on && x.n === who, on ? seen.indexOf(k) + 1 : 0))}</ol>
          </div>
          <div>
            <p className="mb-1.5 text-center text-[13px] font-bold">মূল টেবিল</p>
            <ol className="grid gap-1">{IDX.map((n, k) => item(n, String(k + 1), n === who, !on && k <= at ? k + 1 : 0))}</ol>
          </div>
        </div>
        <p className={note} aria-live="polite"><b className="text-foreground">{bn(looks)} বার</b> দেখেই {who}-কে পাওয়া গেল। {on ? "১০ লাখ নামেও লাগত মাত্র ২০ বারের মতো।" : "শেষের দিকের নামে প্রায় পুরো টেবিল পড়তে হয়।"}</p>
      </div>
    </FigFrame>
  );
}

const ROLES = ["শিক্ষার্থী", "শিক্ষক", "হিসাবরক্ষক", "DBA"];
const RIGHTS: [string, number[]][] = [["নিজের ফল দেখা", [1, 1, 0, 1]], ["নম্বর বসানো", [0, 1, 0, 1]], ["বেতনের হিসাব বদলানো", [0, 0, 1, 1]], ["টেবিল তৈরি ও মোছা", [0, 0, 0, 1]], ["অন্যকে অনুমতি দেওয়া", [0, 0, 0, 1]]];
/** Who may do what in one college database. */
export function RoleAccess() {
  const [i, setI] = useState(1);
  return (
    <FigFrame caption="একই ডেটাবেজ, কিন্তু সবার অনুমতি এক নয়। ভূমিকা বদলে দেখো">
      <div className={wrap}>
        <Tabs items={ROLES} at={i} set={setI} />
        <ul className="mt-4 grid gap-1.5" aria-live="polite">
          {RIGHTS.map(([t, who]) => (
            <li key={t} className={cn("flex items-center justify-between rounded-xl px-3.5 py-3 text-[15px] font-semibold transition", who[i] ? "bg-success/15" : "bg-muted text-muted-foreground")}>
              {t}<b className={who[i] ? "text-success" : "text-danger"}>{who[i] ? "পারবে" : "পারবে না"}</b>
            </li>
          ))}
        </ul>
      </div>
    </FigFrame>
  );
}

const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** The textbook's two hand methods: shift each letter, or multiply its place by 8. */
export function CipherTable() {
  const [word, setWord] = useState("CAESAR");
  const [mul, setMul] = useState(true);
  return (
    <FigFrame caption="একটি শব্দ লিখে দুই পদ্ধতিতে এনক্রিপ্ট করে দেখো">
      <div className={wrap}>
        <Tabs items={["পরের বর্ণ (+1)", "৮ দিয়ে গুণ"]} at={mul ? 1 : 0} set={(k) => setMul(k === 1)} />
        <input value={word} onChange={(e) => setWord(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8))} aria-label="ইংরেজি শব্দ" className="mt-3 h-12 w-full rounded-2xl border border-border bg-card px-4 text-center font-mono text-lg font-bold tracking-[.3em] outline-none" />
        <ul className="mt-3 grid gap-1">
          {word.split("").map((c, k) => {
            const n = AZ.indexOf(c) + 1;
            const v = mul ? n * 8 : n + 1;
            const r = v % 26 || 26;
            return (
              <li key={k} className="flex items-center gap-2 rounded-xl bg-muted px-3 py-1.5 font-mono text-[13.5px]">
                <b className="w-5 text-base">{c}</b>
                <span className="flex-1 text-muted-foreground">{mul ? `${n}×8 = ${v}` : `${n}+1 = ${v}`}{v > 26 ? `, ভাগশেষ ${v % 26}` : ""}</span>
                <span className="grid size-8 place-items-center rounded-lg bg-foreground text-base font-bold text-background">{AZ[r - 1]}</span>
              </li>
            );
          })}
        </ul>
        <p className={note} aria-live="polite">সাইফারটেক্সট: <b className="font-mono text-foreground">{word.split("").map((c) => { const n = AZ.indexOf(c) + 1; return AZ[((mul ? n * 8 : n + 1) % 26 || 26) - 1]; }).join("")}</b></p>
      </div>
    </FigFrame>
  );
}

/** One key, or a pair: how the locked message travels. */
export function KeyPair() {
  const [pair, setPair] = useState(true);
  const key = (x: number, y: number, cls: string) => (
    <g transform={`translate(${x} ${y})`} className={cls}>
      <circle r={9} fill="none" strokeWidth={4.5} />
      <path d="M9 0H34M26 0V9M34 0V9" fill="none" strokeWidth={4.5} strokeLinecap="round" />
    </g>
  );
  const path = "M92 116H268";
  const box: ReactNode = (
    <g>
      <rect x={-17} y={-9} width={34} height={25} rx={5} className="fill-foreground" />
      <path d="M-9 -9V-14a9 9 0 0 1 18 0V-9" fill="none" className="stroke-foreground" strokeWidth={3.5} />
      <circle cy={3} r={3.4} className="fill-background" />
    </g>
  );
  return (
    <FigFrame caption={pair ? "অ্যাসিমেট্রিক: তালা লাগায় প্রাপকের পাবলিক কী, খোলে শুধু তার প্রাইভেট কী" : "সিমেট্রিক: একই কী দিয়ে বন্ধ ও খোলা; আগে কী-টি গোপনে পৌঁছাতে হয়"}>
      <div className={wrap}>
        <Tabs items={["সিমেট্রিক", "অ্যাসিমেট্রিক"]} at={pair ? 1 : 0} set={(k) => setPair(k === 1)} />
        <svg viewBox="0 0 360 220" className={cn(svg, "mt-3")} role="img" aria-label="এনক্রিপশনের কী">
          {[["প্রেরক", 8], ["প্রাপক", 268]].map(([t, x]) => (
            <g key={t}>
              <rect x={Number(x)} y={76} width={84} height={80} rx={14} className="fill-card stroke-foreground" strokeWidth={2} />
              <text x={Number(x) + 42} y={102} textAnchor="middle" className={t13}>{t}</text>
            </g>
          ))}
          {key(33, 128, "stroke-success")}
          {key(293, 128, pair ? "stroke-warning" : "stroke-success")}
          <path d={path} className="stroke-muted-foreground/60" strokeWidth={2} strokeDasharray="5 5" />
          <g><animateMotion dur="3s" repeatCount="indefinite" path={path} />{box}</g>
          <text x={180} y={62} textAnchor="middle" className={t13}>পথে কেউ ধরলেও পড়তে পারবে না</text>
          <text x={50} y={184} textAnchor="middle" className={t13}>{pair ? "পাবলিক কী" : "গোপন কী"}</text>
          <text x={310} y={184} textAnchor="middle" className={t13}>{pair ? "প্রাইভেট কী" : "একই কী"}</text>
          <text x={50} y={204} textAnchor="middle" className="fill-muted-foreground text-[12.5px]">বন্ধ করে</text>
          <text x={310} y={204} textAnchor="middle" className="fill-muted-foreground text-[12.5px]">খোলে</text>
        </svg>
      </div>
    </FigFrame>
  );
}

const DEPTS = [["বিক্রয়", "কে কী কিনল, কত টাকার"], ["হিসাব", "আয়, ব্যয়, কর"], ["মানবসম্পদ", "কর্মী, বেতন, ছুটি"], ["উৎপাদন", "কাঁচামাল ও তৈরি পণ্য"], ["বিপণন", "কোন এলাকায় কোন পণ্যের চাহিদা"], ["গ্রাহকসেবা", "অভিযোগ ও সমাধান"]];
/** One corporate database, many departments. */
export function CorpHub() {
  const [i, setI] = useState(0);
  const pos = DEPTS.map((_, k) => ({ x: 180 + 128 * Math.cos(((k * 60 - 90) * Math.PI) / 180), y: 150 + 112 * Math.sin(((k * 60 - 90) * Math.PI) / 180) }));
  return (
    <FigFrame caption="কর্পোরেট ডেটাবেজ: সব বিভাগ একই জায়গায় রাখে, একই জায়গা থেকে নেয়। বিভাগে চাপ দাও">
      <div className={wrap}>
        <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="কর্পোরেট ডেটাবেজ ও ছয় বিভাগ">
          {pos.map((p, k) => <path key={k} d={`M180 150L${p.x.toFixed(1)} ${p.y.toFixed(1)}`} className={k === i ? "stroke-success" : "stroke-border"} strokeWidth={k === i ? 4 : 2} />)}
          <path d="M136 126v48c0 9 20 15 44 15s44 -6 44 -15v-48" className="fill-foreground" />
          <ellipse cx={180} cy={126} rx={44} ry={14} className="fill-foreground stroke-background" strokeWidth={2} />
          <text x={180} y={166} textAnchor="middle" className="fill-background text-[14px] font-bold">ডেটাবেজ</text>
          {DEPTS.map(([t], k) => (
            <g key={t} role="button" tabIndex={0} aria-label={t} onClick={() => setI(k)} onKeyDown={(e) => e.key === "Enter" && setI(k)} className="cursor-pointer outline-none">
              <rect x={pos[k].x - 49} y={pos[k].y - 22} width={98} height={44} rx={22} className={k === i ? "fill-success" : "fill-card stroke-foreground"} strokeWidth={1.8} />
              <text x={pos[k].x} y={pos[k].y + 5} textAnchor="middle" className={cn("text-[14px] font-bold", k === i ? "fill-background" : "fill-foreground")}>{t}</text>
            </g>
          ))}
        </svg>
        <p className={note} aria-live="polite"><b className="text-foreground">{DEPTS[i][0]}:</b> {DEPTS[i][1]}</p>
      </div>
    </FigFrame>
  );
}

const SALE: [string, string, number][] = [["ঢাকা", "জানু", 40], ["ঢাকা", "ফেব্রু", 55], ["খুলনা", "জানু", 25], ["খুলনা", "ফেব্রু", 30], ["ঢাকা", "জানু", 20]];
/** A crosstab turns a long list into a summary with rows and columns. */
export function CrosstabFlip() {
  const [on, setOn] = useState(false);
  const sum = (a: string, m: string) => SALE.filter((x) => x[0] === a && x[1] === m).reduce((s, x) => s + x[2], 0);
  return (
    <FigFrame caption="ক্রসট্যাব কোয়েরি লম্বা তালিকাকে সারি-কলামের সারাংশ বানায়">
      <div className={wrap}>
        <Tabs items={["মূল টেবিল", "ক্রসট্যাব"]} at={on ? 1 : 0} set={(k) => setOn(k === 1)} />
        <div className="mt-4">
          {on ? <Grid cols={["শাখা", "জানু", "ফেব্রু", "মোট"]} rows={["ঢাকা", "খুলনা"].map((a) => [a, sum(a, "জানু"), sum(a, "ফেব্রু"), sum(a, "জানু") + sum(a, "ফেব্রু")])} on={(_, c) => c > 0} /> : <Grid cols={["শাখা", "মাস", "বিক্রি"]} rows={SALE} />}
        </div>
        <p className={note} aria-live="polite">{on ? "ঢাকার জানুয়ারি: ৪০ + ২০ = ৬০।" : "ঢাকার জানুয়ারি দুই সারিতে ছড়িয়ে আছে।"}</p>
      </div>
    </FigFrame>
  );
}

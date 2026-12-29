"use client";

import { Check, Minus, Plus, Shuffle, X } from "@/components/icons";
import { useMemo, useState } from "react";

import { MathTex } from "@/components/content/math";
import { M } from "@/components/course-kit/maths-text";
import { BASE_NAME, BASES, convert, isValid, type Base } from "@/lib/ict/number";
import { basedTex } from "@/lib/ict/tex";
import { cn } from "@/lib/utils";

import { Bench, BitRow, flip, label, PlayerBar, Seg, useBench, usePlayer, type Experiment } from "@/components/course-kit/bench";
import { chip, field, useLabUse } from "./shared";

type S = { value: string; from: Base; to: Base; width: 8 | 16 };

const EXPERIMENTS: Experiment<S>[] = [
  { title: "১ বাড়ালে কী হয়", ask: "মান এখন 7। **+১** চাপো আর নিচের বিটগুলো দেখো। কয়টি বিট একসঙ্গে বদলাল?", see: "7 (0111) থেকে 8 (1000) হতে চারটি বিটই বদলায়। ডানের সব ঘর ১-এ ভরে গেলে সেগুলো ০ হয় আর বাঁয়ের নতুন ঘরে ১ বসে, ঠিক যেমন 999-এর পরে 1000।", set: { value: "7", from: 10, to: 2, width: 8 } },
  { title: "দ্বিগুণ করলে", ask: "মান 5। **×২** কয়েকবার চাপো। বাইনারির অঙ্কগুলো কোন দিকে সরে?", see: "প্রতিবার সব বিট এক ঘর বাঁয়ে সরে, ডানে একটি ০ বসে: 101 → 1010 → 10100। দশমিকে ১০ দিয়ে গুণ করলে যেমন শেষে ০ বসে, বাইনারিতে ২ দিয়ে গুণ করলেও তা-ই।", set: { value: "5", from: 10, to: 2, width: 8 } },
  { title: "হেক্স কেন ছোট", ask: "মান 255। বাইনারি আর হেক্সাডেসিমালের দৈর্ঘ্য মিলাও। এবার 256 করো।", see: "৮টি বিট মাত্র ২টি হেক্স অঙ্কে (FF) ধরে, কারণ প্রতিটি হেক্স অঙ্ক ঠিক ৪ বিটের সমান। 256 হলে বিট লাগে ৯টি, হেক্সে 100।", set: { value: "255", from: 10, to: 16, width: 16 } },
  { title: "যে ভগ্নাংশ শেষ হয় না", ask: "0.1-কে বাইনারিতে নেওয়া হয়েছে। ধাপগুলো চালিয়ে দেখো ভগ্নাংশ কখনো ০ হয় কি না। এরপর 0.625 দাও।", see: "0.1 বাইনারিতে কখনো শেষ হয় না, তাই ৬ ঘর পরে থামতে হয়। 0.625 শেষ হয় (.101), কারণ এটি ½ + ⅛। কম্পিউটারে দশমিক ভগ্নাংশে সামান্য ভুল আসার কারণও এটি।", set: { value: "0.1", from: 10, to: 2 } },
  { title: "একই অঙ্ক, আলাদা মান", ask: "লেখা আছে 101। **যে পদ্ধতিতে লেখা** ২, ৮, ১০, ১৬ করে বদলাও। দশমিক মান কত কত হয়?", see: "101 বাইনারিতে 5, অক্টালে 65, দশমিকে 101, হেক্সে 257। অঙ্ক একই, কিন্তু প্রতিটি ঘরের মান ভিত্তির ঘাত, তাই ভিত্তি না লিখলে সংখ্যাটি বোঝা যায় না।", set: { value: "101", from: 2, to: 10, width: 16 } },
];

/** Number System Lab: one number in every base, its bits to switch, the steps between any two bases one by one, and practice. */
export function NumberLab({ value: v0 = "25", from: f0 = 10, to: t0 = 2 }: { value?: string; from?: Base; to?: Base }) {
  const bench = useBench<S>({ value: String(v0), from: f0, to: t0, width: 8 });
  const { value, from, to, width } = bench.s;
  const set = bench.set;
  const ok = isValid(value, from);
  const all = useMemo(() => (ok ? BASES.map((b) => ({ b, r: convert(value, from, b).result })) : []), [ok, value, from]);
  const conv = ok ? convert(value, from, to) : null;
  const steps = conv?.steps ?? [];
  const p = usePlayer(steps.length, `${value}|${from}|${to}`, { end: true, ms: 1500 });
  const digits = ok && !value.includes(".") && from !== 10 ? [...value.toUpperCase()] : [];
  const whole = conv && Number.isInteger(conv.decimal) ? conv.decimal : null;
  const max = 2 ** width;
  const put = (n: number) => set({ value: n.toString(from).toUpperCase() });
  const bits = whole !== null && whole < max ? whole.toString(2).padStart(width, "0") : null;

  return (
    <Bench lab="number" bench={bench} experiments={EXPERIMENTS} reading={ok ? all.map(({ b, r }) => [BASE_NAME[b].bn, r]) : undefined}>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <label className="block">
          <span className={label}>সংখ্যা</span>
          <input value={value} onChange={(e) => set({ value: e.target.value.replace(/\s/g, "").slice(0, 24) })} inputMode="text" className={cn(field, "font-mono text-lg", !ok && value && "border-danger")} aria-invalid={!ok} />
        </label>
        <Seg title="যে পদ্ধতিতে লেখা" value={from} options={BASES.map((b) => [b, String(b)] as const)} onChange={(b) => set({ from: b })} />
        <Seg title="যে পদ্ধতিতে নিতে চাও" value={to} options={BASES.map((b) => [b, String(b)] as const)} onChange={(b) => set({ to: b })} />
      </div>
      {!ok && value && <p className="mt-2 text-sm text-danger">{BASE_NAME[from].bn}-এ এই অঙ্ক চলে না। চলে শুধু: {"0123456789ABCDEF".slice(0, from).split("").join(", ")}</p>}
      {ok && (
        <>
          {whole !== null && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button type="button" onClick={() => put(whole - 1)} disabled={whole < 1} className={cn(chip(false), "inline-flex items-center gap-1 disabled:opacity-40")} aria-label="১ কমাও">
                <Minus className="size-3.5" /> ১
              </button>
              <button type="button" onClick={() => put(whole + 1)} disabled={whole >= 2 ** 32} className={cn(chip(false), "inline-flex items-center gap-1 disabled:opacity-40")} aria-label="১ বাড়াও">
                <Plus className="size-3.5" /> ১
              </button>
              <button type="button" onClick={() => put(whole * 2)} disabled={whole >= 2 ** 32} className={cn(chip(false), "disabled:opacity-40")}>× ২</button>
              <button type="button" onClick={() => put(Math.floor(whole / 2))} disabled={whole < 1} className={cn(chip(false), "disabled:opacity-40")}>÷ ২</button>
              <button type="button" onClick={() => put(Math.floor(Math.random() * max))} className={cn(chip(false), "inline-flex items-center gap-1.5")}>
                <Shuffle className="size-3.5" /> যেকোনো
              </button>
            </div>
          )}
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {all.map(({ b, r }) => (
              <li key={b}>
                <button type="button" onClick={() => set({ to: b })} className={cn("h-full w-full rounded-2xl p-3 text-left", b === to ? "bg-foreground text-background" : "bg-muted/70 hover:bg-muted")}>
                  <span className={cn("block text-xs font-semibold", b === to ? "text-background/70" : "text-muted-foreground")}>
                    {BASE_NAME[b].bn} ({b})
                  </span>
                  <span className="mt-0.5 block break-all font-mono text-lg font-bold">{r}</span>
                </button>
              </li>
            ))}
          </ul>
          {whole !== null && (
            <div className="mt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">বিটে ট্যাপ করে ০/১ বদলাও, মান সঙ্গে সঙ্গে বদলাবে</span>
                <Seg value={width} options={[[8, "৮ বিট"], [16, "১৬ বিট"]] as const} onChange={(w) => set({ width: w })} />
              </div>
              {bits ? <BitRow bits={bits} name="বিট" onFlip={(i) => put(parseInt(flip(bits, i), 2))} /> : <p className="text-sm text-muted-foreground">{width} বিটে সবচেয়ে বড় মান {max - 1}। {whole} ধরতে আরও বিট লাগবে।</p>}
              {bits && whole > 0 && (
                <p className="mt-2 break-words font-mono text-sm text-muted-foreground">
                  {[...bits].map((b, i) => (b === "1" ? 2 ** (width - 1 - i) : 0)).filter(Boolean).join(" + ")} = <b className="text-foreground">{whole}</b>
                </p>
              )}
            </div>
          )}
          {digits.length > 0 && digits.length <= 12 && (
            <div className="nd-scroll-thin mt-4 overflow-x-auto">
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">প্রতিটি অঙ্কের স্থানীয় মান</p>
              <div className="flex min-w-max gap-1.5">
                {digits.map((d, i) => {
                  const e = digits.length - 1 - i;
                  const n = "0123456789ABCDEF".indexOf(d);
                  return (
                    <div key={i} className="w-16 rounded-xl bg-muted/70 p-2 text-center">
                      <span className="block font-mono text-lg font-bold">{d}</span>
                      <span className="block text-[13px] text-muted-foreground">
                        <MathTex tex={`\\times ${from}^{${e}}`} />
                      </span>
                      <span className="block font-mono text-sm">{n * from ** e}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {steps.length > 0 && (
            <div className="mt-4">
              <PlayerBar p={p} />
              <ol className="mt-2 flex flex-col gap-1.5 text-sm">
                {steps.slice(0, p.i + 1).map((s, i) => (
                  <li key={i} className={cn("flex gap-2 rounded-xl px-3 py-2", i === p.i && p.i < steps.length - 1 ? "bg-warning-soft" : "bg-muted/50")}>
                    <span className="font-bold text-muted-foreground">{i + 1}.</span>
                    <span className="min-w-0">
                      <M>{s.text}</M>
                      {s.detail && <span className="mt-1 block text-base"><M>{s.detail}</M></span>}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
      <Practice />
    </Bench>
  );
}

function Practice() {
  const [big, setBig] = useState(250);
  const [score, setScore] = useState({ right: 0, all: 0 });
  const make = (top = big) => {
    const pairs: [Base, Base][] = [
      [10, 2],
      [2, 10],
      [2, 8],
      [2, 16],
      [16, 2],
      [8, 10],
      [10, 16],
      [16, 10],
    ];
    const [f, t] = pairs[Math.floor(Math.random() * pairs.length)];
    const n = 5 + Math.floor(Math.random() * top);
    return { f, t, q: n.toString(f).toUpperCase(), a: n.toString(t).toUpperCase() };
  };
  const [p, setP] = useState<ReturnType<typeof make> | null>(null);
  const [ans, setAns] = useState("");
  const [shown, setShown] = useState<null | boolean>(null);
  const mark = useLabUse();
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-border p-3">
      {!p ? (
        <button type="button" onClick={() => (mark(), setP(make()))} className="inline-flex items-center gap-2 text-sm font-semibold">
          <Shuffle className="size-4" /> অনুশীলন: একটি প্রশ্ন দাও
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!ans.trim() || shown !== null) return;
            const right = ans.trim().toUpperCase().replace(/^0+(?=.)/, "") === p.a;
            setShown(right);
            setScore((x) => ({ right: x.right + Number(right), all: x.all + 1 }));
          }}
          className="flex flex-col gap-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Seg value={big} options={[[15, "সহজ"], [250, "মাঝারি"], [4000, "কঠিন"]] as const} onChange={(b) => (setBig(b), setP(make(b)), setAns(""), setShown(null))} />
            {score.all > 0 && <span className="text-sm font-semibold">{score.right}/{score.all} সঠিক</span>}
          </div>
          <p className="text-sm">
            <MathTex tex={basedTex(p.q, p.f)} /> কে {BASE_NAME[p.t].bn}-এ ({p.t}) রূপান্তর করো
          </p>
          <div className="flex gap-2">
            <input value={ans} onChange={(e) => (setAns(e.target.value), setShown(null))} className={cn(field, "font-mono")} aria-label="উত্তর" />
            <button type="submit" className="rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
              যাচাই
            </button>
            <button type="button" onClick={() => (setP(make()), setAns(""), setShown(null))} aria-label="নতুন প্রশ্ন" className="grid size-11 shrink-0 place-items-center rounded-full bg-muted">
              <Shuffle className="size-4" />
            </button>
          </div>
          {shown !== null && (
            <p className={cn("flex items-center gap-1.5 text-sm font-semibold", shown ? "text-success" : "text-danger")}>
              {shown ? <Check className="size-4" /> : <X className="size-4" />} {shown ? "সঠিক!" : `হয়নি, সঠিক উত্তর ${p.a}। উপরের ল্যাবে ধাপগুলো দেখে নাও।`}
            </p>
          )}
        </form>
      )}
    </div>
  );
}

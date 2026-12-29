"use client";

import { MathTex } from "@/components/content/math";
import { M } from "@/components/course-kit/maths-text";
import { addColumns, binarySubtract, complements, signedValue } from "@/lib/ict/number";
import { cn } from "@/lib/utils";

import { Bench, BitRow, flip, label, PlayerBar, Seg, Tile, useBench, usePlayer, type Experiment, type Reading } from "@/components/course-kit/bench";

type S = { a: string; b: string; bits: 4 | 8 | 16; op: "add" | "sub" | "comp"; signed: boolean };

const EXPERIMENTS: Experiment<S>[] = [
  { title: "হাতে থাকে ১", ask: "1011 + 0110। ধাপগুলো একটা একটা করে চালাও। কোন ঘরে প্রথম ১ হাতে থাকে?", see: "ডান থেকে দ্বিতীয় ঘরে ১ + ১ = ১০, তাই ০ লিখে ১ হাতে থাকে। সেই ১ পরের ঘরে যোগ হয়।", set: { op: "add", bits: 8, a: "00001011", b: "00000110", signed: false } },
  { title: "ঘর ফুরিয়ে গেলে", ask: "৪ বিটে 1111 + 0001। যোগফল ঠিক আসছে? এবার বিটের সংখ্যা ৮ করো।", see: "৪ বিটে ফল 0000, কারণ শেষের ১ রাখার ঘর নেই। একে ওভারফ্লো বলে। ৮ বিট নিলে 00010000 (১৬) ঠিকঠাক ধরে।", set: { op: "add", bits: 4, a: "1111", b: "0001", signed: false } },
  { title: "ধনাত্মক যোগে ঋণাত্মক ফল!", ask: "চিহ্নসহ ৮ বিটে 100 + 50। ফল কত দেখাচ্ছে? কেন?", see: "ফল −106। চিহ্নসহ ৮ বিটে সবচেয়ে বড় মান 127, আর 150 তার চেয়ে বড়। যোগফল গিয়ে চিহ্নের বিটে ১ বসিয়ে দেয়, তাই সংখ্যাটি ঋণাত্মক দেখায়।", set: { op: "add", bits: 8, a: "01100100", b: "00110010", signed: true } },
  { title: "বিয়োগ মানে যোগ", ask: "9 − 5 করা হচ্ছে যোগ দিয়ে। ২-এর পরিপূরক কোনটির নেওয়া হলো? শেষের ক্যারির কী হলো?", see: "5-এর ২-এর পরিপূরক নিয়ে 9-এর সঙ্গে যোগ করা হয়। শেষের ক্যারি বাদ দিলে থাকে 0100, মানে 4। এজন্য প্রসেসরে আলাদা বিয়োগের সার্কিট লাগে না।", set: { op: "sub", bits: 8, a: "00001001", b: "00000101", signed: true } },
  { title: "−1 দেখতে কেমন", ask: "A = 1। ২-এর পরিপূরক দেখো। এবার বিটের সংখ্যা ৪ আর ১৬ করো।", see: "−1 সব সময় সব বিট ১: 1111, 11111111… কারণ এর সঙ্গে 1 যোগ করলে সব ঘর ০ হয়ে যায়, ঠিক −1 + 1 = 0।", set: { op: "comp", bits: 8, a: "00000001", b: "00000101", signed: true } },
];

const fit = (s: string, n: number) => s.replace(/[^01]/g, "").slice(-n).padStart(n, "0");

/** Binary arithmetic in 4, 8 or 16 bits: addition column by column, subtraction by 2's complement, complements; unsigned or signed. */
export function ArithLab() {
  const bench = useBench<S>({ a: "00001011", b: "00000110", bits: 8, op: "add", signed: false });
  const { a, b, bits, op, signed } = bench.s;
  const set = bench.set;
  const val = (x: string) => (signed ? signedValue(x) : parseInt(x, 2));
  const cols = addColumns(a, b);
  const sum = cols.map((c) => c.bit).reverse().join("");
  const top = cols[bits - 1].out;
  const sub = binarySubtract(a, b, bits);
  const comp = complements(a, bits);
  const p = usePlayer(op === "add" ? bits : sub.steps.length, `${a}|${b}|${bits}|${op}`, { end: true, ms: 1500 });
  const c = cols[Math.min(p.i, bits - 1)];
  const low = -(2 ** (bits - 1));
  const trueSum = val(a) + val(b);
  const trueDiff = val(a) - val(b);
  const addOk = trueSum === val(sum);
  // A difference below zero can only be read with a sign.
  const diffShown = signed || trueDiff < 0 ? signedValue(sub.result) : parseInt(sub.result, 2);
  const range = signed ? `${low} থেকে ${-low - 1}` : `0 থেকে ${2 ** bits - 1}`;
  const reading: Reading =
    op === "comp"
      ? [["A", a], ["১-এর পরিপূরক", comp.ones], ["২-এর পরিপূরক", comp.twos]]
      : [["কাজ", op === "add" ? "A + B" : "A − B"], ["বিট", bits], ["A", val(a)], ["B", val(b)], ["ফল", op === "add" ? sum : sub.result], ["ফলের মান", op === "add" ? val(sum) : diffShown]];
  const row = (sign: string, cells: string[], cls = "") => (
    <tr className={cls}>
      <td className="pr-2 text-muted-foreground">{sign}</td>
      {cells.map((x, i) => (
        <td key={i} className={cn("min-w-7 px-1 py-0.5 text-center", op === "add" && bits - 1 - i === p.i && p.i < bits - 1 && "bg-warning-soft")}>
          {x}
        </td>
      ))}
    </tr>
  );

  return (
    <Bench lab="arith" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-wrap gap-x-5 gap-y-3">
        <Seg title="কাজ" value={op} options={[["add", "যোগ"], ["sub", "বিয়োগ"], ["comp", "পরিপূরক"]] as const} onChange={(x) => set({ op: x })} />
        <Seg title="কত বিটে" value={bits} options={[[4, "৪"], [8, "৮"], [16, "১৬"]] as const} onChange={(n) => set({ bits: n, a: fit(a, n), b: fit(b, n) })} />
        <Seg title="সংখ্যা" value={signed ? 1 : 0} options={[[0, "চিহ্ন ছাড়া"], [1, "চিহ্নসহ (+/−)"]] as const} onChange={(x) => set({ signed: !!x })} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{bits} বিটে ধরে {range}</p>
      <div className="mt-3 flex flex-col gap-3">
        {(op === "comp" ? (["a"] as const) : (["a", "b"] as const)).map((k) => (
          <div key={k}>
            <span className={label}>
              {k.toUpperCase()} = <b className="font-mono text-sm text-foreground">{val(bench.s[k])}</b>
            </span>
            <BitRow bits={bench.s[k]} name={k.toUpperCase()} weights={bits < 16} onFlip={(i) => set(k === "a" ? { a: flip(a, i) } : { b: flip(b, i) })} />
          </div>
        ))}
      </div>

      {op === "add" && (
        <div className="mt-4">
          <PlayerBar p={p} name="ঘর" />
          <div className="nd-scroll-thin mt-2 overflow-x-auto rounded-2xl bg-muted/60 p-3">
            <table className="font-mono text-lg font-bold">
              <tbody>
                {row("হাতে", Array.from({ length: bits }, (_, i) => (bits - 1 - i <= p.i && cols[bits - 1 - i].carry ? "1" : "")), "text-sm text-danger")}
                {row("", [...a])}
                {row("+", [...b])}
                {row("=", Array.from({ length: bits }, (_, i) => (bits - 1 - i <= p.i ? String(cols[bits - 1 - i].bit) : "·")), "[&>td]:border-t [&>td]:border-foreground/40")}
              </tbody>
            </table>
          </div>
          <p className="mt-2 rounded-xl bg-muted/50 px-3 py-2 text-sm">
            ডান থেকে {p.i + 1} নম্বর ঘর: {c.a} + {c.b}
            {c.carry ? " + হাতের 1" : ""} = {c.sum.toString(2)}। তাই <b>{c.bit}</b> লিখি{c.out ? ", হাতে থাকে 1" : ""}।
          </p>
          {p.i === bits - 1 && (
            <p className={cn("mt-2 rounded-xl px-3 py-2 text-sm font-semibold", addOk ? "bg-success-soft" : "bg-danger-soft")}>
              {val(a)} + {val(b)} = {trueSum}
              {addOk ? `, ${bits} বিটে ঠিকমতো ধরেছে।${top ? " বাঁয়ের বাড়তি ক্যারিটি বাদ যায়।" : ""}` : `, কিন্তু ${bits} বিটে দেখাচ্ছে ${val(sum)}। মানটি সীমার (${range}) বাইরে, এটিই ওভারফ্লো।`}
            </p>
          )}
        </div>
      )}
      {op === "sub" && (
        <div className="mt-4 flex flex-col gap-2">
          <PlayerBar p={p} />
          {sub.steps.slice(0, p.i + 1).map((s, i) => (
            <p key={i} className="rounded-xl bg-muted/50 px-3 py-2 text-sm">
              {i + 1}. <M>{s.text}</M>
              <span className="nd-scroll-thin mt-1 block overflow-x-auto text-base">
                <M>{s.detail ?? ""}</M>
              </span>
            </p>
          ))}
          {p.i === sub.steps.length - 1 && (
            <p className={cn("rounded-xl px-3 py-2 text-sm font-semibold", trueDiff === diffShown ? "bg-success-soft" : "bg-danger-soft")}>
              <MathTex tex={`${val(a)} - (${val(b)}) = ${trueDiff}`} />
              {trueDiff === diffShown ? <>, {bits} বিটে <span className="font-mono">{sub.result}</span></> : `, কিন্তু ${bits} বিটে দেখাচ্ছে ${diffShown}। মানটি সীমার বাইরে, তাই ধরেনি।`}
            </p>
          )}
        </div>
      )}
      {op === "comp" && (
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <Tile name="মূল সংখ্যা">{comp.padded}</Tile>
          <Tile name="১-এর পরিপূরক (সব বিট উল্টে)">{comp.ones}</Tile>
          <Tile name="২-এর পরিপূরক (তার সঙ্গে ১ যোগ)" on>{comp.twos}</Tile>
          <p className="text-sm text-muted-foreground sm:col-span-3">
            চিহ্নসহ পড়লে {signedValue(a)} হয়ে গেল <b className="text-foreground">{signedValue(comp.twos)}</b>।{" "}
            {signedValue(a) === low ? `${low}-এর ধনাত্মক রূপ ${bits} বিটে ধরে না, তাই একই থাকে।` : "বাঁয়ের প্রথম বিট ১ মানে সংখ্যাটি ঋণাত্মক।"}
          </p>
        </div>
      )}
    </Bench>
  );
}

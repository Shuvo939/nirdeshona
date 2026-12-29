"use client";

import { useMemo } from "react";

import { MathTex } from "@/components/content/math";
import { booleanTex } from "@/lib/ict/tex";
import { canonicalSop, gateCount, mintermsOf, simplify } from "@/lib/ict/logic";
import { cn } from "@/lib/utils";

import { Bench, label, Seg, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { Bit, field, TruthTable } from "./shared";

type S = { mode: "expr" | "table"; expr: string; other: string; env: Record<string, boolean>; n: number; cells: number[] };

const EXPERIMENTS: Experiment<S>[] = [
  { title: "ডি মরগান সত্যি?", ask: "(A+B)' আর A'B' পাশাপাশি। সব সারিতে মিলছে? এবার দ্বিতীয়টি A'+B' করে দেখো।", see: "(A+B)' = A'·B' সব সারিতে মেলে। কিন্তু A'+B' মেলে না, সেটি (AB)'-এর সমান। পূরক ভাঙলে চিহ্ন বদলায়, এটাই ডি মরগানের সূত্র।", set: { mode: "expr", expr: "(A+B)'", other: "A'B'" } },
  { title: "গেট বাঁচাও", ask: "AB + AB' + A'B বানাতে কয়টি গেট লাগে? সরল রূপে কয়টি?", see: "সরল করলে হয় A + B, একটি মাত্র OR গেট। কম গেট মানে কম খরচ, কম বিদ্যুৎ, দ্রুত সার্কিট। এজন্যই সরল করা হয়।", set: { mode: "expr", expr: "AB + AB' + A'B", other: "" } },
  { title: "সারণি থেকে রাশি", ask: "তিন ইনপুটের মধ্যে অন্তত দুটি ১ হলে Y = ১ বসানো আছে। রাশি কী এল? একটা ঘর বদলে দেখো।", see: "AB + AC + BC, মানে যেকোনো দুটি একসঙ্গে ১। তিন বিচারকের ভোটের যন্ত্র এভাবেই বানানো যায়: আগে সারণি, তারপর রাশি, তারপর সার্কিট।", set: { mode: "table", n: 3, cells: [3, 5, 6, 7] } },
  { title: "সিঁড়ির বাতি", ask: "দুই সুইচের যেকোনো একটি বদলালেই বাতি বদলাবে। Y কোন সারিগুলোতে ১? রাশিটি কোন গেট?", see: "A'B + AB', মানে XOR। সুইচ দুটি আলাদা অবস্থায় থাকলে বাতি জ্বলে, একই অবস্থায় থাকলে নেভে।", set: { mode: "table", n: 2, cells: [1, 2] } },
  { title: "A লাগেই না", ask: "AB + A'B। এক এক করে A আর B বদলাও। কোনটি বদলালে Y বদলায় না?", see: "A বদলালে কিছু হয় না, Y সব সময় B-র সমান। AB + A'B = B(A + A') = B।", set: { mode: "expr", expr: "AB + A'B", other: "B", env: { A: false, B: true } } },
];

function analyse(expr: string) {
  try {
    const { vars, minterms } = mintermsOf(expr);
    return { vars, minterms, simple: simplify(vars, minterms), canon: canonicalSop(vars, minterms) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
type Good = { vars: string[]; minterms: number[]; simple: string; canon: string };

/** Boolean expressions both ways: write one and see its table, simplest form and gates; or fill a table and get the expression. */
export function BooleanLab({ expr: e0 = "A + A'B" }: { expr?: string }) {
  const bench = useBench<S>({ mode: "expr", expr: e0, other: "", env: {}, n: 3, cells: [3, 5, 6, 7] });
  const { mode, expr, other, env, n, cells } = bench.s;
  const set = bench.set;
  const tableVars = [..."ABCD"].slice(0, n);
  const a = useMemo(() => {
    if (mode === "expr") return analyse(expr);
    const v = [..."ABCD"].slice(0, n);
    const m = cells.filter((x) => x < 2 ** n).sort((x, y) => x - y);
    return { vars: v, minterms: m, simple: simplify(v, m), canon: canonicalSop(v, m) };
  }, [mode, expr, n, cells]);
  const b = useMemo(() => (mode === "expr" && other.trim() ? analyse(other) : null), [mode, other]);
  const A = "error" in a ? null : (a as Good);
  const B = b && !("error" in b) ? (b as Good) : null;
  const vars = A ? (mode === "table" ? tableVars : [...new Set([...A.vars, ...(B?.vars ?? [])])].sort()) : [];
  const at = (r: Good, m: number) => {
    // This row of all variables, as a row of the expression's own variables.
    const k = r.vars.reduce((x, v) => x * 2 + ((m >> (vars.length - 1 - vars.indexOf(v))) & 1), 0);
    return r.minterms.includes(k) ? 1 : 0;
  };
  const rows = A && vars.length <= 5 ? Array.from({ length: 2 ** vars.length }, (_, m) => [...vars.map((_, i) => (m >> (vars.length - 1 - i)) & 1), at(A, m), ...(B ? [at(B, m)] : [])]) : [];
  const same = B && rows.length > 0 && rows.every((r) => r[vars.length] === r[vars.length + 1]);
  const live = vars.reduce((m, v) => m * 2 + Number(!!env[v]), 0);
  const written = A ? gateCount(mode === "expr" ? expr : A.canon) : 0;
  const least = A ? gateCount(A.simple) : 0;
  const reading: Reading | undefined = A ? [["রাশি", mode === "expr" ? expr : A.canon], ["সরল রূপ", A.simple], ["গেট (আগে)", written], ["গেট (পরে)", least]] : undefined;
  const pickRow = (m: number) => set({ env: Object.fromEntries(vars.map((v, i) => [v, !!((m >> (vars.length - 1 - i)) & 1)])) });

  return (
    <Bench lab="boolean" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <Seg title="কোথা থেকে শুরু" value={mode} options={[["expr", "রাশি লিখে"], ["table", "সত্যক সারণি বসিয়ে"]] as const} onChange={(m) => set({ mode: m })} />
      {mode === "expr" ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={label}>রাশি (AB মানে AND, + মানে OR, {"'"} মানে NOT, ^ মানে XOR)</span>
            <input value={expr} onChange={(e) => set({ expr: e.target.value })} className={cn(field, "font-mono text-lg")} spellCheck={false} autoCapitalize="characters" />
          </label>
          <label className="block">
            <span className={label}>আরেকটি রাশি, সমান কি না মেলাতে</span>
            <input value={other} onChange={(e) => set({ other: e.target.value })} placeholder="A'B'" className={cn(field, "font-mono text-lg")} spellCheck={false} autoCapitalize="characters" />
          </label>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Seg title="চলক" value={n} options={[[2, "২টি"], [3, "৩টি"], [4, "৪টি"]] as const} onChange={(k) => set({ n: k, cells: cells.filter((x) => x < 2 ** k) })} />
          <button type="button" onClick={() => A && set({ mode: "expr", expr: A.simple, other: "" })} className="h-9 rounded-full bg-muted px-3.5 text-sm font-semibold">এই রাশি নিয়ে এগোও</button>
          <p className="w-full text-sm text-muted-foreground">নিচের সারণিতে সারি চেপে ঠিক করো কোথায় Y = 1। রাশি নিজে তৈরি হবে।</p>
        </div>
      )}
      {"error" in a && <p className="mt-3 text-sm text-danger">{a.error}</p>}
      {b && "error" in b && <p className="mt-2 text-sm text-danger">{b.error}</p>}
      {A && (
        <>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <div className="rounded-2xl bg-foreground p-3 text-background">
              <span className="block text-xs font-semibold text-background/70">সরলতম রূপ</span>
              <span className="block overflow-x-auto text-xl font-bold"><MathTex tex={`Y = ${booleanTex(A.simple)}`} /></span>
              <span className="mt-1 block text-sm text-background/80">
                গেট লাগে {least}টি{written > least ? `, আগে লাগত ${written}টি` : ""}
              </span>
            </div>
            <div className="rounded-2xl bg-muted/60 p-3">
              <span className="block text-xs font-semibold text-muted-foreground">যে সারিগুলোতে Y = 1</span>
              <span className="text-base"><MathTex tex={`\\Sigma m(${A.minterms.join(",\\,") || "-"})`} /></span>
              <span className="mt-1 block overflow-x-auto text-sm text-muted-foreground"><MathTex tex={`= ${booleanTex(A.canon)}`} /></span>
            </div>
          </div>
          {B && <p className={cn("mt-3 rounded-xl px-3 py-2 text-sm font-semibold", same ? "bg-success-soft" : "bg-danger-soft")}>{same ? "দুটি রাশি সমান, সব সারিতে Y মিলেছে।" : "রাশি দুটি সমান নয়। লাল সারিগুলোতে মান আলাদা।"}</p>}
          {mode === "expr" && vars.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              {vars.map((v) => (
                <span key={v} className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold">{v}</span>
                  <Bit on={!!env[v]} label={`${v} = ${env[v] ? 1 : 0}`} onClick={() => set({ env: { ...env, [v]: !env[v] } })} />
                </span>
              ))}
              {rows[live] && (
                <span className="font-mono text-lg font-bold">
                  → Y = {rows[live][vars.length]}
                  {B && `, Y₂ = ${rows[live][vars.length + 1]}`}
                </span>
              )}
            </div>
          )}
          {rows.length > 0 && (
            <div className="mt-4 max-h-[28rem] overflow-y-auto">
              <TruthTable
                head={[...vars, "Y", ...(B ? ["Y₂"] : [])]}
                rows={rows}
                highlight={mode === "expr" ? live : undefined}
                bad={B ? rows.flatMap((r, i) => (r[vars.length] !== r[vars.length + 1] ? [i] : [])) : undefined}
                onRow={mode === "expr" ? pickRow : (m) => set({ cells: cells.includes(m) ? cells.filter((x) => x !== m) : [...cells, m] })}
              />
            </div>
          )}
        </>
      )}
    </Bench>
  );
}

"use client";

import { useMemo, useState } from "react";

import { MathTex } from "@/components/content/math";
import { booleanTex } from "@/lib/ict/tex";
import { canonicalSop, mintermsOf, simplify } from "@/lib/ict/logic";
import { cn } from "@/lib/utils";

import { field, LabFrame, TruthTable, useLabUse } from "./shared";

function analyse(expr: string) {
  try {
    const { vars, minterms } = mintermsOf(expr);
    return { vars, minterms, simple: simplify(vars, minterms), canon: canonicalSop(vars, minterms) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

/** Write a Boolean expression: its truth table, minterms and simplest sum of products; compare two. */
export function BooleanLab({ expr: e0 = "A + A'B" }: { expr?: string }) {
  const [expr, setExpr] = useState(e0);
  const [other, setOther] = useState("");
  const mark = useLabUse();
  const a = useMemo(() => analyse(expr), [expr]);
  const b = useMemo(() => (other.trim() ? analyse(other) : null), [other]);
  const vars = "vars" in a && a.vars ? [...new Set([...a.vars, ...(b && "vars" in b && b.vars ? b.vars : [])])].sort() : [];
  const rows = useMemo(() => {
    if (!("minterms" in a) || vars.length > 5) return [];
    const ev = (r: ReturnType<typeof analyse>, m: number) => {
      if (!r || !("vars" in r) || !r.vars) return null;
      // Map this row of all variables onto the expression's own variables.
      let k = 0;
      r.vars.forEach((v) => {
        const bit = (m >> (vars.length - 1 - vars.indexOf(v))) & 1;
        k = k * 2 + bit;
      });
      return r.minterms!.includes(k) ? 1 : 0;
    };
    return Array.from({ length: 2 ** vars.length }, (_, m) => [...vars.map((_, i) => (m >> (vars.length - 1 - i)) & 1), ev(a, m) ?? "", ...(b ? [ev(b, m) ?? "?"] : [])]);
  }, [a, b, vars]);
  const same = b && "minterms" in b && rows.length > 0 && rows.every((r) => r[vars.length] === r[vars.length + 1]);

  return (
    <LabFrame>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-muted-foreground">বুলিয়ান রাশি — A–E চলক; + (OR), · বা পাশাপাশি (AND), {"'"} (NOT), ^ (XOR)</span>
        <input value={expr} onChange={(e) => (mark(), setExpr(e.target.value))} className={cn(field, "font-mono text-lg")} spellCheck={false} />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {["AB + AB'", "(A+B)(A+C)", "(A+B)'", "A'B + AB'", "AB + BC + CA"].map((x) => (
          <button key={x} type="button" onClick={() => setExpr(x)} className="rounded-full bg-muted px-3 py-1.5 text-sm">
            <MathTex tex={booleanTex(x)} />
          </button>
        ))}
      </div>
      {"error" in a ? (
        <p className="mt-3 text-sm text-danger">{a.error}</p>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-2xl bg-foreground p-3 text-background">
            <span className="block text-xs font-semibold text-background/70">সরলতম রূপ</span>
            <span className="block overflow-x-auto text-xl font-bold"><MathTex tex={`Y = ${booleanTex(a.simple!)}`} /></span>
          </div>
          <div className="rounded-2xl bg-muted/60 p-3">
            <span className="block text-xs font-semibold text-muted-foreground">মিনটার্ম (যেখানে Y = 1)</span>
            <span className="text-base"><MathTex tex={`\\Sigma m(${a.minterms!.join(",\\,") || "-"})`} /></span>
            <span className="mt-1 block overflow-x-auto text-sm text-muted-foreground"><MathTex tex={`= ${booleanTex(a.canon!)}`} /></span>
          </div>
        </div>
      )}
      <label className="mt-4 block">
        <span className="mb-1 block text-xs font-semibold text-muted-foreground">মেলাতে চাও? আরেকটি রাশি (যেমন ডি মরগান যাচাই)</span>
        <input value={other} onChange={(e) => setOther(e.target.value)} placeholder="A'B'" className={cn(field, "font-mono")} spellCheck={false} />
      </label>
      {b && "error" in b && <p className="mt-2 text-sm text-danger">{b.error}</p>}
      {b && !("error" in b) && <p className={cn("mt-2 text-sm font-semibold", same ? "text-success" : "text-danger")}>{same ? "দুটি রাশি সমান — সব সারিতে Y মিলেছে।" : "রাশি দুটি সমান নয় — হলুদ নয় এমন সারিতে পার্থক্য দেখো।"}</p>}
      {rows.length > 0 && (
        <div className="mt-4">
          <TruthTable head={[...vars, "Y", ...(b ? ["Y₂"] : [])]} rows={rows} />
        </div>
      )}
    </LabFrame>
  );
}

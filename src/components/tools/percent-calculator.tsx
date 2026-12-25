"use client";

import { TrendingDown, TrendingUp } from "@/components/icons";
import { useState } from "react";

import { toBanglaDigits, toLatinDigits } from "@/lib/tools/amount-words";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { field, Label, panel, Segmented, Stat } from "./ui";

type Mode = "of" | "what" | "change" | "discount" | "vat";

const num = (s: string) => {
  const v = Number(toLatinDigits(s).replace(/,/g, ""));
  return s.trim() && Number.isFinite(v) ? v : null;
};

/** Everyday percentages: X% of Y, what percent, change, discount and VAT. */
export function PercentCalculator({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const P = t.percent;
  const [mode, setMode] = useState<Mode>("of");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [vatIn, setVatIn] = useState(false);
  const f = (v: number, d = 2) => {
    const s = Number(v.toFixed(d)).toLocaleString("en-US", { maximumFractionDigits: d });
    return locale === "bn" ? toBanglaDigits(s) : s;
  };
  const A = num(a);
  const B = num(b);
  const labels: Record<Mode, [string, string]> = {
    of: ["%", P.price],
    what: ["A", "B"],
    change: ["A", "B"],
    discount: [P.price, P.off],
    vat: [P.price, P.rate],
  };
  const q = { of: P.ofQ, what: P.whatQ, change: P.changeQ }[mode as "of" | "what" | "change"];
  let out: React.ReactNode = null;
  if (A !== null && B !== null) {
    if (mode === "of") out = <Stat big value={f((A / 100) * B)} label={P.result} />;
    if (mode === "what" && B !== 0) out = <Stat big value={`${f((A / B) * 100)}%`} label={P.result} />;
    if (mode === "change" && A !== 0) {
      const c = ((B - A) / Math.abs(A)) * 100;
      out = (
        <div className={cn("flex items-center justify-center gap-3 rounded-2xl px-4 py-5", c >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
          {c >= 0 ? <TrendingUp className="size-8" /> : <TrendingDown className="size-8" />}
          <span className="font-display text-4xl font-bold tabular-nums">{f(Math.abs(c))}%</span>
          <span className="font-semibold">{c >= 0 ? P.up : P.downW}</span>
        </div>
      );
    }
    if (mode === "discount") {
      const save = (A * B) / 100;
      out = (
        <div className="grid grid-cols-2 gap-2">
          <Stat big value={`৳${f(A - save)}`} label={P.pay} />
          <Stat big value={`৳${f(save)}`} label={P.save} />
        </div>
      );
    }
    if (mode === "vat") {
      const base = vatIn ? A / (1 + B / 100) : A;
      const vat = (base * B) / 100;
      out = (
        <div className="grid grid-cols-3 gap-2">
          <Stat value={`৳${f(base)}`} label={P.withoutVat} />
          <Stat value={`৳${f(vat)}`} label={P.vatAmount} />
          <Stat value={`৳${f(base + vat)}`} label={P.withVat} />
        </div>
      );
    }
  }
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Segmented
        label={P.result}
        value={mode}
        onChange={(m) => {
          setMode(m);
          if (m === "vat" && !b) setB("15");
        }}
        options={(Object.keys(P.modes) as Mode[]).map((m) => ({ id: m, label: P.modes[m] }))}
      />
      <section className={cn(panel, "flex flex-col gap-4")}>
        {q && <p className="text-lg font-semibold">{q.replace("{a}", a || "A").replace("{b}", b || "B")}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="pa">{labels[mode][0]}</Label>
            <input id="pa" inputMode="decimal" value={a} onChange={(e) => setA(e.target.value.slice(0, 16))} className={cn(field, "h-12 text-lg font-semibold tabular-nums")} />
          </div>
          <div>
            <Label htmlFor="pb">{labels[mode][1]}</Label>
            <input id="pb" inputMode="decimal" value={b} onChange={(e) => setB(e.target.value.slice(0, 16))} className={cn(field, "h-12 text-lg font-semibold tabular-nums")} />
          </div>
        </div>
        {mode === "vat" && <Segmented label={P.vatAmount} value={vatIn ? "in" : "out"} onChange={(v) => setVatIn(v === "in")} options={[{ id: "out", label: P.withoutVat }, { id: "in", label: P.withVat }]} />}
        <div aria-live="polite">{out}</div>
      </section>
    </div>
  );
}

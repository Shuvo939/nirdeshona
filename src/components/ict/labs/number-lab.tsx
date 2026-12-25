"use client";

import { Check, Shuffle, X } from "@/components/icons";
import { useMemo, useState } from "react";

import { MathTex } from "@/components/content/math";
import { M } from "@/components/ict/maths-text";
import { BASE_NAME, BASES, convert, isValid, type Base } from "@/lib/ict/number";
import { basedTex } from "@/lib/ict/tex";
import { cn } from "@/lib/utils";

import { chip, chipRow, field, LabFrame, useLabUse } from "./shared";

/** Number System Lab: one number in every base, the steps between any two, and practice. */
export function NumberLab({ value: v0 = "25", from: f0 = 10, to: t0 = 2 }: { value?: string; from?: Base; to?: Base }) {
  const [value, setValue] = useState(String(v0));
  const [from, setFrom] = useState<Base>(f0);
  const [to, setTo] = useState<Base>(t0);
  const mark = useLabUse();
  const ok = isValid(value, from);
  const all = useMemo(() => (ok ? BASES.map((b) => ({ b, r: convert(value, from, b).result })) : []), [ok, value, from]);
  const conv = ok ? convert(value, from, to) : null;
  const digits = ok && !value.includes(".") && from !== 10 ? [...value.toUpperCase()] : [];

  return (
    <LabFrame>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">সংখ্যা</span>
          <input
            value={value}
            onChange={(e) => (mark(), setValue(e.target.value.replace(/\s/g, "").slice(0, 24)))}
            inputMode="text"
            className={cn(field, "font-mono text-lg", !ok && value && "border-danger")}
            aria-invalid={!ok}
          />
        </label>
        <div>
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">যে পদ্ধতিতে লেখা</span>
          <div className={chipRow}>
            {BASES.map((b) => (
              <button key={b} type="button" onClick={() => (mark(), setFrom(b))} className={chip(b === from)}>
                {b}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">যে পদ্ধতিতে নিতে চাও</span>
          <div className={chipRow}>
            {BASES.map((b) => (
              <button key={b} type="button" onClick={() => (mark(), setTo(b))} className={chip(b === to)}>
                {b}
              </button>
            ))}
          </div>
        </div>
      </div>
      {!ok && value && <p className="mt-2 text-sm text-danger">{BASE_NAME[from].bn}-এ এই অঙ্ক চলে না — অনুমোদিত অঙ্ক: {"0123456789ABCDEF".slice(0, from).split("").join(", ")}</p>}
      {ok && (
        <>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {all.map(({ b, r }) => (
              <li key={b} className={cn("rounded-2xl p-3", b === to ? "bg-foreground text-background" : "bg-muted/70")}>
                <span className={cn("block text-xs font-semibold", b === to ? "text-background/70" : "text-muted-foreground")}>
                  {BASE_NAME[b].bn} ({b})
                </span>
                <span className="mt-0.5 block break-all font-mono text-lg font-bold">{r}</span>
              </li>
            ))}
          </ul>
          {digits.length > 0 && digits.length <= 12 && (
            <div className="nd-scroll-thin mt-4 overflow-x-auto">
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">প্রতিটি অঙ্কের স্থানীয় মান</p>
              <div className="flex min-w-max gap-1.5">
                {digits.map((d, i) => {
                  const p = digits.length - 1 - i;
                  const n = "0123456789ABCDEF".indexOf(d);
                  return (
                    <div key={i} className="w-16 rounded-xl bg-muted/70 p-2 text-center">
                      <span className="block font-mono text-lg font-bold">{d}</span>
                      <span className="block text-[13px] text-muted-foreground">
                        <MathTex tex={`\\times ${from}^{${p}}`} />
                      </span>
                      <span className="block font-mono text-sm">{n * from ** p}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {conv && conv.steps.length > 0 && (
            <ol className="mt-4 flex flex-col gap-1.5 text-sm">
              {conv.steps.map((s, i) => (
                <li key={i} className="flex gap-2 rounded-xl bg-muted/50 px-3 py-2">
                  <span className="font-bold text-muted-foreground">{i + 1}.</span>
                  <span className="min-w-0">
                    <M>{s.text}</M>
                    {s.detail && <span className="mt-1 block text-base"><M>{s.detail}</M></span>}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      <Practice />
    </LabFrame>
  );
}

function Practice() {
  const make = () => {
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
    const n = 5 + Math.floor(Math.random() * 250);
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
            setShown(ans.trim().toUpperCase().replace(/^0+(?=.)/, "") === p.a);
          }}
          className="flex flex-col gap-2"
        >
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
              {shown ? <Check className="size-4" /> : <X className="size-4" />} {shown ? "সঠিক!" : `হয়নি — সঠিক উত্তর ${p.a}। উপরের ল্যাবে ধাপগুলো দেখে নাও।`}
            </p>
          )}
        </form>
      )}
    </div>
  );
}

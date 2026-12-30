"use client";

import { useState } from "react";

import { Copy, Receipt } from "@/components/icons";
import Link from "@/components/ui/link";
import { groupAmount, parseAmount, takaInWords } from "@/lib/tools/amount-words";
import { handOver } from "@/lib/browser/draft";
import { taskPath } from "@/lib/tools/studios";
import { cn, href } from "@/lib/utils";

import { iconBtn, softBtn } from "../base/parts";
import { card, copyText, note, Pick, type Props } from "./parts";

/** An amount of taka in words, in both languages, and in figures. */
export function WordsTool({ locale, L }: Props) {
  const T = L.w;
  const [raw, setRaw] = useState("");
  const [system, setSystem] = useState<"indian" | "international">("indian");
  const amount = parseAmount(raw);
  const big = amount !== null && amount >= 1e14;
  const rows: [string, "bn" | "en", string][] = amount === null || big ? [] : [[T.bn, "bn", takaInWords(amount, "bn")], [T.en, "en", takaInWords(amount, "en", system)], [T.digitsBn, "bn", `৳${groupAmount(amount, "bn")}`], [T.digitsEn, "en", `৳${groupAmount(amount, "en", system)}`]];
  return (
    <div data-calc data-ready className="flex flex-col gap-4">
      <section className={cn(card, "grid gap-4 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_16rem] md:items-end")}>
        <label className="text-sm font-semibold">
          {T.amount}
          <span className="mt-1.5 flex items-center rounded-2xl border border-border bg-background pl-4 focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-foreground/10">
            <span className="text-2xl font-bold text-muted-foreground">৳</span>
            <input data-in="amount" inputMode="decimal" autoComplete="off" value={raw} maxLength={24} placeholder={T.ph} onChange={(e) => setRaw(e.target.value)} className="h-14 w-full min-w-0 bg-transparent px-3 text-2xl font-bold tabular-nums outline-none placeholder:text-lg placeholder:font-normal placeholder:text-muted-foreground" />
          </span>
        </label>
        <div><p className="mb-1.5 text-sm font-semibold">{T.system}</p><Pick label={T.system} value={system} options={[["indian", T.indian], ["international", T.intl]]} onChange={setSystem} /></div>
      </section>
      <div aria-live="polite" className="flex flex-col gap-3">
        {raw.trim() && amount === null && <p className="px-1 text-sm font-medium text-danger">{T.bad}</p>}
        {big && <p className="px-1 text-sm font-medium text-danger">{T.big}</p>}
        {rows.length > 0 && (
          <ul className={cn(card, "overflow-hidden")}>
            {rows.map(([name, lang, text], i) => (
              <li key={name} className="flex items-center gap-2 border-t border-border py-3 pl-4 pr-2 first:border-t-0 sm:pl-5">
                <div className="min-w-0 flex-1"><p className="text-xs font-medium text-muted-foreground">{name}</p><p lang={lang} data-words={i < 2 ? lang : undefined} className={cn("break-words font-semibold leading-relaxed", i < 2 && "text-lg")}>{text}</p></div>
                <button type="button" onClick={() => copyText(text, L)} aria-label={`${L.copy}: ${name}`} title={L.copy} className={iconBtn}><Copy className="size-5" /></button>
              </li>
            ))}
          </ul>
        )}
        {rows.length > 0 && <Link href={href(locale, taskPath("calc/receipt"))} onClick={() => handOver("bill", { text: String(amount) })} className={cn(softBtn, "self-start bg-card")}><Receipt className="size-4" /> {T.bill}</Link>}
      </div>
      <p className={note}>{T.tip}</p>
    </div>
  );
}

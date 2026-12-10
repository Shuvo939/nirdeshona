"use client";

import { useMemo, useState } from "react";

import { groupAmount, parseAmount, takaInWords } from "@/lib/tools/amount-words";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { CopyButton, field, Label, panel, Segmented } from "./ui";

/** Taka in words for cheques and receipts, in Bangla and English. */
export function AmountWords({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const M = t.amount;
  const [raw, setRaw] = useState("");
  const [system, setSystem] = useState<"indian" | "international">("indian");
  const amount = parseAmount(raw);
  const tooBig = amount !== null && amount >= 1e15;
  const out = useMemo(
    () => (amount === null || tooBig ? null : { bn: takaInWords(amount, "bn"), en: takaInWords(amount, "en", system), digitsBn: groupAmount(amount, "bn"), digitsEn: groupAmount(amount, "en", system) }),
    [amount, tooBig, system],
  );
  const rows = out
    ? [
        { label: M.bn, text: out.bn, lang: "bn" },
        { label: M.en, text: out.en, lang: "en" },
        { label: M.digits, text: `৳ ${locale === "bn" ? out.digitsBn : out.digitsEn}`, lang: locale },
      ]
    : [];
  return (
    <div className="flex flex-col gap-5">
      <section className={cn(panel, "grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end")}>
        <div>
          <Label htmlFor="amt">{M.amount}</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-muted-foreground">৳</span>
            <input id="amt" inputMode="decimal" autoFocus value={raw} onChange={(e) => setRaw(e.target.value.slice(0, 24))} placeholder={M.ph} className={cn(field, "h-14 pl-10 text-2xl font-bold tabular-nums")} />
          </div>
        </div>
        <Segmented label={M.system} value={system} onChange={setSystem} options={[{ id: "indian", label: M.indian }, { id: "international", label: M.intl }]} />
      </section>
      {raw && amount === null && <p className="text-sm text-danger">{M.invalid}</p>}
      {tooBig && <p className="text-sm text-danger">{M.tooBig}</p>}
      {out && (
        <ul className="flex flex-col gap-3" aria-live="polite">
          {rows.map((r) => (
            <li key={r.label} className={cn(panel, "flex flex-col gap-3 sm:flex-row sm:items-center")}>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{r.label}</p>
                <p lang={r.lang} className="mt-1 break-words text-lg font-semibold leading-relaxed sm:text-xl">
                  {r.text}
                </p>
              </div>
              <CopyButton text={r.text} label={M.copy} done={M.copied} />
            </li>
          ))}
        </ul>
      )}
      <p className="rounded-2xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">{M.tip}</p>
    </div>
  );
}

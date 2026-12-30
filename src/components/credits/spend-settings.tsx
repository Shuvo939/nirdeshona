"use client";

import { useState } from "react";

import { toast } from "@/components/community/toast";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import { cn } from "@/lib/utils";

export type Choice = { upTo: number; perDay: number | null; perMonth: number | null };
const UP_TO = [0, 5, 10, 20];
const LIMITS = { perDay: [null, 10, 20, 50, 100], perMonth: [null, 100, 300, 600, 1000] } as const;

/** When Disha may spend without asking, and the person's own ceilings. Saved as you choose. */
export function SpendSettings({ lang, first, className }: { lang: Locale; first: Choice; className?: string }) {
  const T = creditText(lang).spend;
  const [v, setV] = useState(first);
  const save = async (part: Partial<Choice>) => {
    const before = v;
    setV({ ...v, ...part });
    const ok = await fetch("/api/credits", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(part) }).then((r) => r.ok, () => false);
    toast(ok ? T.saved : T.failed);
    if (!ok) setV(before);
  };
  const n = (x: number) => formatNumber(x, lang);
  const row = (label: string, options: readonly (number | null)[], now: number | null, name: (x: number | null) => string, set: (x: number | null) => void) => (
    <fieldset className="mt-5">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {/* A number chosen elsewhere that isn't in the list is still shown. */}
        {(options.includes(now) ? options : [...options, now]).map((x) => (
          <button key={String(x)} type="button" aria-pressed={x === now} onClick={() => x !== now && set(x)} className={cn("min-h-11 rounded-full border px-4 text-sm font-medium tabular-nums transition", x === now ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}>
            {name(x)}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <section className={className ?? "rounded-3xl bg-card p-5 shadow-soft sm:p-6"} data-spend-settings>
      <h2 className="text-lg font-semibold">{T.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{T.note}</p>
      {row(T.upTo, UP_TO, v.upTo, (x) => (x ? T.upToN.replace("{n}", n(x)) : T.ask), (x) => void save({ upTo: x ?? 0 }))}
      {row(T.perDay, LIMITS.perDay, v.perDay, (x) => (x === null ? T.none : n(x)), (x) => void save({ perDay: x }))}
      {row(T.perMonth, LIMITS.perMonth, v.perMonth, (x) => (x === null ? T.none : n(x)), (x) => void save({ perMonth: x }))}
      <p className="mt-4 text-xs text-muted-foreground">{T.exams}</p>
    </section>
  );
}

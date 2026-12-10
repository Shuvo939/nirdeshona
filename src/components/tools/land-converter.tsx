"use client";

import { useMemo, useState } from "react";

import { toBanglaDigits, toLatinDigits } from "@/lib/tools/amount-words";
import { convertLand, LAND_UNITS, roundLand, type LandUnit } from "@/lib/tools/land";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { CopyButton, field, Label, panel } from "./ui";

/** Bangladesh land units: type in any unit, see all of them. */
export function LandConverter({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const L = t.land;
  const [raw, setRaw] = useState("1");
  const [unit, setUnit] = useState<LandUnit>("decimal");
  const value = Number(toLatinDigits(raw).replace(/,/g, ""));
  const ok = raw.trim() !== "" && Number.isFinite(value) && value >= 0;
  const rows = useMemo(() => (ok ? convertLand(value, unit) : []), [ok, value, unit]);
  const show = (v: number) => {
    const s = roundLand(v).toLocaleString("en-US", { maximumFractionDigits: 6 });
    return locale === "bn" ? toBanglaDigits(s) : s;
  };
  const name = (id: LandUnit) => LAND_UNITS.find((u) => u.id === id)![locale];
  const summary = rows.map((r) => `${show(r.value)} ${name(r.id)}`).join("\n");
  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <section className={cn(panel, "flex h-fit flex-col gap-4")}>
        <div>
          <Label htmlFor="land-v">{L.value}</Label>
          <input id="land-v" inputMode="decimal" value={raw} onChange={(e) => setRaw(e.target.value.slice(0, 18))} className={cn(field, "h-14 text-2xl font-bold tabular-nums")} />
        </div>
        <div>
          <Label>{L.unit}</Label>
          <div className="grid grid-cols-2 gap-1.5">
            {LAND_UNITS.map((u) => (
              <button key={u.id} type="button" onClick={() => setUnit(u.id)} aria-pressed={unit === u.id} className={cn("rounded-xl border px-3 py-2 text-left text-sm font-semibold transition", unit === u.id ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}>
                {u[locale]}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className={panel} aria-live="polite">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-bold">{L.result}</h2>
          <CopyButton text={summary} label={L.copy} done="✓" />
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => { setRaw(String(roundLand(r.value))); setUnit(r.id); }} className={cn("flex w-full items-baseline justify-between gap-3 rounded-2xl px-4 py-3 text-left transition", r.id === unit ? "bg-foreground text-background" : "bg-muted/70 hover:bg-muted")}>
                <span className="text-sm font-medium opacity-80">{name(r.id)}</span>
                <span className="truncate font-display text-lg font-bold tabular-nums">{show(r.value)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">{L.note}</p>
      </section>
    </div>
  );
}

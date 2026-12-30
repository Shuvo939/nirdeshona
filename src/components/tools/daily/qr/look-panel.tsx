"use client";

import { useId, useRef } from "react";

import { ImagePlus, RotateCcw, X } from "@/components/icons";
import { toast } from "@/components/community/toast";
import type { DailyText } from "@/lib/i18n/daily-studio";
import { logoOf } from "@/lib/browser/qr";
import { DOTS, draw, EYES, FRAMES, LABEL_MAX, PLAIN, PRESETS, type Look, type Matrix } from "@/lib/tools/daily/qr";
import { cn } from "@/lib/utils";

import { chip, Field, Input, Slider, softBtn } from "../../base/parts";

type T = DailyText["qr"];
/** A corner of a code, enough to show a look. */
const SAMPLE: Matrix = { size: 21, on: (x, y) => ((x * 5 + y * 7 + x * y) % 7) % 3 === 0 || (x + y) % 5 === 0 };
const Sample = ({ look }: { look: Look }) => {
  const id = useId().replace(/\W/g, "");
  return <span aria-hidden className="block size-12 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: draw(SAMPLE, { ...look, logo: "", frame: "none", gap: 1 }, { id }).svg }} />;
};

/** How the code looks: ready looks first, then every part on its own. */
export function LookPanel({ T, n, look, onChange }: { T: T; n: (v: number) => string; look: Look; onChange: (l: Look) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const set = (p: Partial<Look>) => onChange({ ...look, ...p });
  const paint = (key: "ink" | "ink2" | "eye" | "paper", label: string) => (
    <label key={key} className="flex min-h-11 items-center gap-2.5 text-sm font-medium lg:min-h-9">
      <input type="color" data-paint={key} value={look[key] || (key === "paper" ? "#ffffff" : look.ink)} onChange={(e) => set({ [key]: e.target.value })} className="size-9 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5" /> {label}
    </label>
  );
  const tick = (label: string, on: boolean, turn: (on: boolean) => void) => (
    <label className="flex min-h-11 items-center gap-2.5 text-sm lg:min-h-9">
      <input type="checkbox" checked={on} onChange={(e) => turn(e.target.checked)} className="size-5 shrink-0 accent-foreground lg:size-4" /> {label}
    </label>
  );
  const row = <K extends "dots" | "eyes" | "frame">(key: K, label: string, all: readonly Look[K][], names: Record<Look[K], string>) => (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {all.map((x) => <button key={x} type="button" data-look={`${key}-${x}`} aria-pressed={look[key] === x} onClick={() => set({ [key]: x, ...(key === "frame" && !look.label ? { label: T.labelDefault } : {}) } as Partial<Look>)} className={cn(chip, "px-3 max-lg:min-h-11")}>{names[x]}</button>)}
      </div>
    </fieldset>
  );
  const give = async (f?: File) => {
    if (!f) return;
    const logo = await logoOf(f).catch(() => "");
    if (logo) set({ logo });
    else toast(T.badLogo);
  };
  return (
    <div data-qr-look className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 flex w-full items-center justify-between text-sm font-semibold">{T.ready}</legend>
        <div className="grid grid-cols-4 gap-2">
          {PRESETS.map((p) => {
            const l: Look = { ...PLAIN, ...p.look };
            const on = (Object.keys(PLAIN) as (keyof Look)[]).every((k) => ["logo", "logoSize", "plate", "label", "frame", "gap"].includes(k) || l[k] === look[k]);
            return (
              <button key={p.id} type="button" data-preset={p.id} aria-pressed={on} onClick={() => onChange({ ...l, logo: look.logo, logoSize: look.logoSize, plate: look.plate, frame: look.frame, label: look.label, gap: look.gap })} className="flex flex-col items-center gap-1 overflow-hidden rounded-xl border border-border p-1.5 text-xs font-medium transition hover:bg-muted aria-pressed:border-foreground aria-pressed:ring-1 aria-pressed:ring-foreground">
                <Sample look={l} /> {T.presets[p.id as keyof T["presets"]]}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{T.logo}</legend>
        <input ref={file} type="file" accept="image/*" hidden data-qr-logo onChange={(e) => (void give(e.target.files?.[0]), (e.target.value = ""))} />
        {look.logo ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={look.logo} alt="" className="size-12 rounded-lg border border-border object-contain" />
              <button type="button" onClick={() => file.current?.click()} className={cn(softBtn, "flex-1")}><ImagePlus className="size-4" /></button>
              <button type="button" onClick={() => set({ logo: "" })} aria-label={T.dropLogo} title={T.dropLogo} className={softBtn}><X className="size-4" /></button>
            </div>
            <Slider label={T.logoSize} value={Math.round(look.logoSize * 100)} range={[14, 26]} rest={22} shown={`${n(Math.round(look.logoSize * 100))}%`} onChange={(v) => set({ logoSize: v / 100 })} reset={T.back} />
            {tick(T.plate, look.plate, (plate) => set({ plate }))}
          </div>
        ) : (
          <button type="button" onClick={() => file.current?.click()} className={cn(softBtn, "w-full border-dashed")}><ImagePlus className="size-4" /> {T.addLogo}</button>
        )}
      </fieldset>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">{T.colors}</legend>
        <div className="grid grid-cols-2 gap-x-2">
          {paint("ink", T.ink)}
          {look.paper && paint("paper", T.paper)}
          {look.ink2 && paint("ink2", T.ink2)}
          {look.eye && paint("eye", T.eye)}
        </div>
        {tick(T.blend, !!look.ink2, (on) => set({ ink2: on ? "#7e22ce" : "" }))}
        {tick(T.ownEye, !!look.eye, (on) => set({ eye: on ? look.ink : "" }))}
        {tick(T.clear, !look.paper, (on) => set({ paper: on ? "" : "#ffffff" }))}
      </fieldset>
      {row("dots", T.dots, DOTS, T.dotsAre)}
      {row("eyes", T.eyes, EYES, T.eyesAre)}
      {row("frame", T.frame, FRAMES, T.frames)}
      {look.frame !== "none" && <Field label={T.label}><Input value={look.label} maxLength={LABEL_MAX} onChange={(e) => set({ label: e.target.value })} data-qr-label /></Field>}
      <Slider label={T.gap} value={look.gap} range={[1, 8]} rest={PLAIN.gap} shown={n(look.gap)} onChange={(gap) => set({ gap })} reset={T.back} />
      <button type="button" onClick={() => onChange(PLAIN)} className={cn(softBtn, "self-start")}><RotateCcw className="size-4" /> {T.back}</button>
    </div>
  );
}

"use client";

import { ChevronDown, Crosshair } from "@/components/icons";
import type { MouseEvent } from "react";

import { formatNumber } from "@/lib/i18n/config";
import { publicUrl } from "@/lib/storage/url";
import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { Hint, inputBase, Plain, SolutionChip } from "../ui";

type Area = { x: number; y: number; w: number; h: number; label: string };

function Picture({ src, children, onPick, disabled }: { src: string; children?: React.ReactNode; onPick?: (x: number, y: number) => void; disabled?: boolean }) {
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if (!onPick || disabled) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * 1000) / 10;
    const y = Math.round(((e.clientY - r.top) / r.height) * 1000) / 10;
    onPick(Math.min(100, Math.max(0, x)), Math.min(100, Math.max(0, y)));
  };
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-border bg-muted", onPick && !disabled && "cursor-crosshair")} onClick={click}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={publicUrl(src) ?? ""} alt="" className="block h-auto w-full select-none" draggable={false} />
      {children}
    </div>
  );
}

/** Tap the right place in a picture. */
export function HotspotBlock({ view, response, onChange, result, showSolution, locked, labels }: BlockProps<"hotspot">) {
  const mark = result?.marks.answer;
  const solution = showSolution ? ((result?.solution as Area[] | undefined) ?? []) : [];
  return (
    <div className="flex flex-col gap-3">
      <p className="font-semibold leading-relaxed">
        <Plain text={view.question} />
      </p>
      {!locked && <Hint>{labels.hotspotHint}</Hint>}
      <Picture src={view.image} disabled={locked} onPick={(x, y) => onChange({ x, y })}>
        {mark !== true &&
          solution.map((a, i) => (
            <span
              key={i}
              className="absolute rounded-lg border-2 border-dashed border-success bg-success/15"
              style={{ left: `${a.x}%`, top: `${a.y}%`, width: `${a.w}%`, height: `${a.h}%` }}
              title={a.label}
            />
          ))}
        {response && (
          <span
            className={cn(
              "pointer-events-none absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 shadow",
              mark === true ? "border-success bg-success text-white" : mark === false ? "border-danger bg-danger text-white" : "border-white bg-foreground text-background",
            )}
            style={{ left: `${response.x}%`, top: `${response.y}%` }}
            aria-hidden
          >
            <Crosshair className="size-4" />
          </span>
        )}
      </Picture>
      {result?.tips?.map((tip, i) => (
        <p key={i} className="rounded-xl bg-muted px-3 py-2 text-sm">
          {tip}
        </p>
      ))}
      {mark !== true && solution.some((a) => a.label) && (
        <div className="flex flex-wrap gap-1.5">
          {solution.filter((a) => a.label).map((a, i) => (
            <SolutionChip key={i}>{a.label}</SolutionChip>
          ))}
        </div>
      )}
    </div>
  );
}

/** Numbered points on a picture; the reader picks a name for each. */
export function LabellingBlock({ view, response, onChange, result, showSolution, locked, labels, locale }: BlockProps<"labelling">) {
  const values = response?.values ?? {};
  const solution = (showSolution ? (result?.solution as Record<string, string> | undefined) : undefined) ?? {};
  const n = (i: number) => formatNumber(i + 1, locale);
  const tone = (id: string) => {
    const m = result?.marks[id];
    return m === true ? "border-success bg-success text-white" : m === false ? "border-danger bg-danger text-white" : values[id] ? "border-white bg-foreground text-background" : "border-foreground bg-background text-foreground";
  };
  return (
    <div className="flex flex-col gap-3">
      {view.prompt && (
        <p className="font-semibold leading-relaxed">
          <Plain text={view.prompt} />
        </p>
      )}
      {!locked && <Hint>{labels.labelHint}</Hint>}
      <Picture src={view.image}>
        {view.points.map((p, i) => (
          <span
            key={p.id}
            className={cn("absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-xs font-bold shadow", tone(p.id))}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          >
            {n(i)}
          </span>
        ))}
      </Picture>
      <ul className="grid gap-2 sm:grid-cols-2">
        {view.points.map((p, i) => {
          const m = result?.marks[p.id];
          return (
            <li
              key={p.id}
              className={cn(
                "flex flex-wrap items-center gap-2 rounded-2xl border-2 p-2",
                m === true ? "border-success bg-success-soft" : m === false ? "border-danger bg-danger-soft" : "border-border bg-card",
              )}
            >
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-bold", tone(p.id))}>{n(i)}</span>
              <span className="relative min-w-0 flex-1">
                <select
                  aria-label={labels.point.replace("{n}", n(i))}
                  value={values[p.id] ?? ""}
                  disabled={locked}
                  onChange={(e) => onChange({ values: { ...values, [p.id]: e.target.value } })}
                  className={cn(inputBase, "h-10 w-full appearance-none border-border pr-8")}
                >
                  <option value="">{labels.choose}</option>
                  {view.labels.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              </span>
              {m !== true && solution[p.id] && <SolutionChip>{solution[p.id]}</SolutionChip>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

"use client";

import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useEffect, useState } from "react";

import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { Hint, Plain } from "../ui";

export function OrderingBlock({ view, response, onChange, result, showSolution, locked, labels, locale }: BlockProps<"ordering">) {
  const order = response?.order ?? view.items;
  const [drag, setDrag] = useState<number | null>(null);
  const solution = (showSolution ? (result?.solution as string[] | undefined) : undefined) ?? [];

  // The starting order counts as an answer, so "check" works without moving anything.
  useEffect(() => {
    if (!response) onChange({ order: view.items });
  }, [response, onChange, view.items]);

  const move = (from: number, to: number) => {
    if (locked || to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    onChange({ order: next });
  };

  return (
    <div className="flex flex-col gap-3">
      {view.prompt && (
        <p className="font-semibold leading-relaxed">
          <Plain text={view.prompt} />
        </p>
      )}
      {!locked && <Hint>{labels.orderHint}</Hint>}
      <ol className="flex flex-col gap-2">
        {order.map((item, i) => {
          const mark = result?.marks[item];
          const rightPos = solution.indexOf(item);
          return (
            <li
              key={item}
              draggable={!locked}
              onDragStart={() => setDrag(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (drag !== null) move(drag, i);
                setDrag(null);
              }}
              className={cn(
                "flex items-center gap-2 rounded-2xl border-2 bg-card p-2 transition",
                mark === true ? "border-success bg-success-soft" : mark === false ? "border-danger bg-danger-soft" : "border-border",
                drag === i && "opacity-50",
              )}
            >
              {!locked && <GripVertical className="hidden size-4 shrink-0 cursor-grab text-muted-foreground sm:block" />}
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold">{formatNumber(i + 1, locale)}</span>
              <span className="flex-1 leading-relaxed">{item}</span>
              {mark === false && rightPos >= 0 && (
                <span className="shrink-0 rounded-lg border border-dashed border-success bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">→ {formatNumber(rightPos + 1, locale)}</span>
              )}
              {!locked && (
                <span className="flex shrink-0 gap-1">
                  <button type="button" aria-label={labels.moveUp} disabled={i === 0} onClick={() => move(i, i - 1)} className="grid size-9 place-items-center rounded-xl border border-border hover:border-primary disabled:opacity-30">
                    <ArrowUp className="size-4" />
                  </button>
                  <button type="button" aria-label={labels.moveDown} disabled={i === order.length - 1} onClick={() => move(i, i + 1)} className="grid size-9 place-items-center rounded-xl border border-border hover:border-primary disabled:opacity-30">
                    <ArrowDown className="size-4" />
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

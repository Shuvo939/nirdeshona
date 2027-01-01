"use client";

import { useRef } from "react";

import { cn } from "@/lib/utils";

/** The line between two parts of the studio: drag it, or move it with the arrow keys. `at` and the change are in px. */
export function Splitter({ label, flat, onMove }: { label: string; /** It lies flat and moves up and down. */ flat?: boolean; onMove: (by: number) => void }) {
  const from = useRef<number | null>(null);
  const at = (e: { clientX: number; clientY: number }) => (flat ? e.clientY : e.clientX);
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={flat ? "horizontal" : "vertical"}
      onPointerDown={(e) => {
        from.current = at(e);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (from.current === null) return;
        const by = at(e) - from.current;
        if (!by) return;
        from.current = at(e);
        onMove(by);
      }}
      onPointerUp={() => (from.current = null)}
      onPointerCancel={() => (from.current = null)}
      onKeyDown={(e) => {
        const by = { ArrowLeft: -24, ArrowUp: -24, ArrowRight: 24, ArrowDown: 24 }[e.key];
        if (!by || /Up|Down/.test(e.key) !== !!flat) return;
        e.preventDefault();
        onMove(by);
      }}
      className={cn("relative z-10 shrink-0 touch-none bg-border outline-none transition-colors before:absolute hover:bg-sky-500 focus-visible:bg-sky-500 active:bg-sky-500", flat ? "h-px w-full cursor-row-resize before:-inset-y-1.5 before:inset-x-0" : "w-px cursor-col-resize before:-inset-x-1.5 before:inset-y-0")}
    />
  );
}

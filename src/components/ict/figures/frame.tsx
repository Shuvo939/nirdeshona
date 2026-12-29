import type { ReactNode } from "react";

import { M } from "@/components/course-kit/maths-text";
import { cn } from "@/lib/utils";

/** A figure's card: the drawing, its caption and an optional legend under it. */
export function FigFrame({ children, caption, legend, className }: { children: ReactNode; caption?: string; legend?: [string, string][]; className?: string }) {
  return (
    <figure className={cn("not-prose overflow-hidden rounded-3xl bg-card shadow-soft", className)}>
      <div className="nd-figure nd-scroll-thin overflow-x-auto bg-[radial-gradient(circle_at_1px_1px,var(--border)_1px,transparent_0)] [background-size:18px_18px] p-3 sm:p-5">{children}</div>
      {(caption || legend) && (
        <figcaption className="border-t border-border px-4 py-3 text-sm">
          {caption && <p className="font-semibold"><M>{caption}</M></p>}
          {legend && (
            <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {legend.map(([k, v]) => (
                <li key={k} className="flex items-center gap-1.5">
                  <span className={cn("size-2.5 rounded-full", k)} /> {v}
                </li>
              ))}
            </ul>
          )}
        </figcaption>
      )}
    </figure>
  );
}

/** A labelled device box (computer, phone, router…) drawn in the figure's own coordinates. */
export function Device({ x, y, w = 92, h = 56, label, sub, dark }: { x: number; y: number; w?: number; h?: number; label: string; sub?: string; dark?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} className={dark ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.5} />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 3 : h / 2 + 5)} textAnchor="middle" className={cn("text-[13px] font-bold", dark ? "fill-background" : "fill-foreground")}>
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" className={cn("text-[12px]", dark ? "fill-background/70" : "fill-muted-foreground")}>
          {sub}
        </text>
      )}
    </g>
  );
}

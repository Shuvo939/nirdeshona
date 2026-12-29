import type { ReactNode } from "react";

import { FigFrame } from "@/components/ict/figures/frame";
import { cn } from "@/lib/utils";

/* Drawings for prepositions: a ball and a box, ways of moving, time from large to small, and one word that branches. */

const box = "fill-card stroke-foreground";
const ball = "fill-success";
const Box = ({ x = 30, y = 26, open }: { x?: number; y?: number; open?: boolean }) => <rect x={x} y={y} width={40} height={32} rx={4} strokeWidth={2} className={open ? "fill-muted stroke-foreground" : box} />;

const PLACE: Record<string, ReactNode> = {
  in: <><Box open /><circle cx={50} cy={44} r={9} className={ball} /></>,
  on: <><Box /><circle cx={50} cy={17} r={9} className={ball} /></>,
  over: <><Box y={36} /><path d="M24 22 Q50 -8 76 22" fill="none" strokeWidth={1.5} strokeDasharray="3 3" className="stroke-muted-foreground" /><circle cx={50} cy={11} r={8} className={ball} /></>,
  under: <><path d="M28 24 H72 M32 24 V62 M68 24 V62" fill="none" strokeWidth={3} strokeLinecap="round" className="stroke-foreground" /><circle cx={50} cy={52} r={9} className={ball} /></>,
  beside: <><Box x={18} /><circle cx={71} cy={49} r={9} className={ball} /></>,
  between: <><rect x={8} y={26} width={26} height={32} rx={4} strokeWidth={2} className={box} /><rect x={66} y={26} width={26} height={32} rx={4} strokeWidth={2} className={box} /><circle cx={50} cy={49} r={9} className={ball} /></>,
  behind: <><circle cx={66} cy={26} r={11} className={ball} /><Box /></>,
  among: <>{[[12, 12], [44, 6], [74, 14], [10, 44], [74, 44], [42, 48]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={16} height={14} rx={3} strokeWidth={2} className={box} />)}<circle cx={51} cy={34} r={8} className={ball} /></>,
  at: <><path d="M50 60 C36 42 34 36 34 28 A16 16 0 0 1 66 28 C66 36 64 42 50 60 Z" strokeWidth={2} className={box} /><circle cx={50} cy={28} r={7} className={ball} /></>,
};

const Arrow = ({ d }: { d: string }) => <path d={d} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="stroke-success" />;
const PATH: Record<string, ReactNode> = {
  to: <><Box x={58} y={18} /><Arrow d="M6 34 H50 M43 27 L50 34 L43 41" /></>,
  into: <><Box x={44} y={16} open /><Arrow d="M6 32 H66 M59 25 L66 32 L59 39" /></>,
  "out of": <><Box x={10} y={16} open /><Arrow d="M32 32 H92 M85 25 L92 32 L85 39" /></>,
  across: <><rect x={2} y={24} width={96} height={18} className="fill-muted-foreground/25" /><path d="M6 33 H94" strokeDasharray="8 6" strokeWidth={1.5} className="stroke-muted-foreground" /><Arrow d="M50 60 V8 M43 15 L50 8 L57 15" /></>,
  through: <>{[[18, 10], [40, 6], [62, 10], [18, 44], [40, 46], [62, 44]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x + 8} cy={y + 5} r={8} strokeWidth={2} className={box} />)}<Arrow d="M4 32 H94 M87 25 L94 32 L87 39" /></>,
  along: <><path d="M2 48 Q28 36 50 48 T98 48" fill="none" strokeWidth={8} className="stroke-muted-foreground/30" /><Arrow d="M6 26 Q28 14 50 26 T92 26 M83 20 L92 26 L83 33" /></>,
  towards: <><circle cx={86} cy={34} r={7} className="fill-muted-foreground" /><Arrow d="M6 34 H56 M49 27 L56 34 L49 41" /></>,
};
/** Which picture there is for a word (the lab asks). */
export const PLACE_IDS = Object.keys(PLACE);
export const PATH_IDS = Object.keys(PATH);

export function PrepPicture({ p, className }: { p: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 66" className={cn("h-20 w-auto", className)} aria-hidden>
      {PLACE[p] ?? PATH[p]}
    </svg>
  );
}

function Pictures({ items, caption }: { items: { p: string; eg: string }[]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <ul className={cn("grid grid-cols-2 gap-2", items.length > 6 ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
        {items.map((x) => (
          <li key={x.p} className="flex min-w-0 flex-col items-center gap-1 rounded-2xl border border-border bg-card px-2 py-2.5 text-center">
            <PrepPicture p={x.p} />
            <b lang="en">{x.p}</b>
            <span className="text-xs text-muted-foreground" lang="en">{x.eg}</span>
          </li>
        ))}
      </ul>
    </FigFrame>
  );
}
export const PlaceBoxes = Pictures;
export const PathArrows = Pictures;

/** Large times outside, a point of time in the middle. */
export function NestedTime({ rings, caption }: { rings: { p: string; big: string; eg: string }[]; caption?: string }) {
  const ring = (i: number): ReactNode =>
    i >= rings.length ? null : (
      <div className={cn("rounded-3xl border p-3 text-center", i === rings.length - 1 ? "border-success bg-success-soft" : "border-border bg-card")}>
        <p className="flex flex-wrap items-baseline justify-center gap-x-2">
          <b className="text-xl" lang="en">{rings[i].p}</b>
          <span className="text-sm">{rings[i].big}</span>
        </p>
        <p className={cn("text-xs text-muted-foreground", i < rings.length - 1 && "mb-2")} lang="en">{rings[i].eg}</p>
        {ring(i + 1)}
      </div>
    );
  return (
    <FigFrame caption={caption}>
      <div className="mx-auto max-w-sm">{ring(0)}</div>
    </FigFrame>
  );
}

/** One word and the prepositions it can take, each with its own meaning. */
export function WordFan({ word, items, caption }: { word: string; items: { p: string; bn: string; eg: string }[]; caption?: string }) {
  return (
    <FigFrame caption={caption}>
      <div className="mx-auto grid max-w-md grid-cols-[auto_1fr] items-center gap-x-3">
        <b className="rounded-2xl bg-foreground px-3 py-2 text-lg text-background" lang="en">{word}</b>
        <ul className="flex flex-col gap-1.5 border-l-2 border-border py-1 pl-3">
          {items.map((x) => (
            <li key={x.p} className="flex flex-wrap items-baseline gap-x-2 rounded-xl border border-border bg-card px-3 py-1.5">
              <b className="text-success" lang="en">{x.p}</b>
              <span className="text-sm text-muted-foreground" lang="en">{x.eg}</span>
              <span className="ml-auto text-sm font-semibold">{x.bn}</span>
            </li>
          ))}
        </ul>
      </div>
    </FigFrame>
  );
}

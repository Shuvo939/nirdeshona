import type { ReactNode } from "react";

import type { StudioSlug } from "@/lib/tools/studios";

/* A small picture of the work each studio does, in its own colour (currentColor of the tint). */
const soft = { fill: "currentColor", fillOpacity: 0.16 } as const;
const mid = { fill: "currentColor", fillOpacity: 0.4 } as const;
const full = { fill: "currentColor" } as const;
const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const sheet = { className: "fill-white dark:fill-white/10" } as const;
const bar = (x: number, y: number, w: number, s: object = soft) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height="4" rx="2" {...s} />;

const ART: Record<StudioSlug, ReactNode> = {
  cv: (
    <>
      <rect x="42" y="8" width="60" height="80" rx="6" {...sheet} />
      <rect x="42" y="8" width="20" height="80" rx="6" {...soft} />
      <circle cx="52" cy="22" r="6" {...mid} />
      {[bar(68, 18, 26, full), bar(68, 26, 18), bar(68, 40, 28), bar(68, 48, 24), bar(68, 56, 28), bar(68, 70, 16, mid), bar(47, 38, 10), bar(47, 46, 8), bar(47, 54, 10)]}
    </>
  ),
  photo: (
    <>
      <rect x="44" y="12" width="56" height="70" rx="6" {...sheet} />
      <circle cx="72" cy="38" r="11" {...mid} />
      <path d="M50 78c2-16 11-23 22-23s20 7 22 23z" {...soft} />
      <path d="M36 24V10a6 6 0 0 1 6-6h12M90 4h12a6 6 0 0 1 6 6v14M108 70v14a6 6 0 0 1-6 6H90M54 90H42a6 6 0 0 1-6-6V70" {...line} />
    </>
  ),
  pdf: (
    <>
      <rect x="34" y="20" width="42" height="56" rx="5" {...soft} />
      <rect x="48" y="14" width="42" height="56" rx="5" className="fill-white dark:fill-zinc-700" />
      <path d="M50 58l10-13 8 9 6-6 12 14H50z" {...mid} />
      <circle cx="78" cy="28" r="5" {...mid} />
      <path d="M98 46h16M108 39l7 7-7 7" {...line} />
    </>
  ),
  letters: (
    <>
      <rect x="46" y="8" width="52" height="60" rx="5" {...sheet} />
      {[bar(54, 18, 22, full), bar(54, 28, 36), bar(54, 36, 32), bar(54, 44, 36)]}
      <path d="M34 44l38 24 38-24v38a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6z" className="fill-white dark:fill-zinc-700" />
      <path d="M34 44l38 24 38-24v38a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6z" {...soft} />
      <path d="M34 46l38 23 38-23" {...line} />
    </>
  ),
  results: (
    <>
      <rect x="30" y="10" width="84" height="76" rx="8" {...sheet} />
      {[[42, 58, 16], [58, 48, 26], [74, 52, 22], [90, 34, 40]].map(([x, y, h], n) => (
        <rect key={x} x={x} y={y} width="10" height={h} rx="3" {...(n === 3 ? mid : soft)} />
      ))}
      <path d="M44 46l18-12 16 6 20-20" {...line} />
      <circle cx="98" cy="20" r="4" {...full} />
    </>
  ),
  text: (
    <>
      <rect x="28" y="12" width="88" height="72" rx="8" {...sheet} />
      {[bar(38, 24, 52, mid), bar(38, 34, 66), bar(38, 44, 58), bar(38, 54, 30)]}
      <path d="M74 50v12" {...line} />
      <rect x="82" y="66" width="28" height="12" rx="6" {...full} />
    </>
  ),
  calc: (
    <>
      <rect x="44" y="6" width="56" height="84" rx="9" {...sheet} />
      <rect x="52" y="15" width="40" height="16" rx="4" {...soft} />
      <rect x="76" y="21" width="12" height="4" rx="2" {...full} />
      {[40, 54, 68].flatMap((y) => [52, 67, 82].map((x) => <rect key={`${x}${y}`} x={x} y={y} width="10" height="9" rx="3" {...(x === 82 ? mid : soft)} />))}
    </>
  ),
  daily: (
    <>
      <rect x="32" y="16" width="62" height="60" rx="8" {...sheet} />
      <path d="M32 32v-8a8 8 0 0 1 8-8h46a8 8 0 0 1 8 8v8z" {...mid} />
      {[42, 53, 64, 75].flatMap((x) => [40, 51, 62].map((y) => <circle key={`${x}${y}`} cx={x + 3} cy={y + 2} r="2.6" {...soft} />))}
      <circle cx="96" cy="68" r="19" className="fill-white dark:fill-zinc-700" />
      <circle cx="96" cy="68" r="17" {...line} />
      <path d="M96 58v11l7 4" {...line} />
    </>
  ),
};

export function StudioArt({ studio, className }: { studio: StudioSlug; className?: string }) {
  return (
    <svg viewBox="0 0 144 96" aria-hidden className={className}>
      {ART[studio]}
    </svg>
  );
}

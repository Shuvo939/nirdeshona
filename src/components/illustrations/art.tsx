import type { ReactNode } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/*
 * Brand illustrations drawn with SVG/CSS and the design tokens, so they follow dark mode
 * and never need image files. Decorative only (aria-hidden).
 */

/** Home hero: an open guide book with floating cards for exams, results and the four pillars. */
export function HeroArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 440" className={cn("h-auto w-full", className)} aria-hidden fill="none">
      <defs>
        <linearGradient id="ha-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--secondary)" />
          <stop offset="1" stopColor="var(--accent-soft)" />
        </linearGradient>
        <linearGradient id="ha-page" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--card)" />
          <stop offset="1" stopColor="var(--muted)" />
        </linearGradient>
        <filter id="ha-shadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="black" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* backdrop blob + orbits */}
      <path d="M86 120c40-74 150-104 238-82 96 24 170 92 158 190-12 100-104 168-214 176-108 8-196-46-214-130-10-50 6-104 32-154z" fill="url(#ha-sky)" />
      <ellipse cx="262" cy="232" rx="232" ry="150" stroke="var(--primary)" strokeOpacity=".18" strokeDasharray="4 8" />
      <ellipse cx="262" cy="232" rx="186" ry="112" stroke="var(--accent)" strokeOpacity=".3" strokeDasharray="2 10" />

      {/* open book */}
      <g filter="url(#ha-shadow)">
        <path d="M262 150c-38-22-92-28-140-18v190c48-10 102-4 140 18V150z" fill="url(#ha-page)" stroke="var(--border)" />
        <path d="M262 150c38-22 92-28 140-18v190c-48-10-102-4-140 18V150z" fill="var(--card)" stroke="var(--border)" />
        <path d="M262 150v190" stroke="var(--primary)" strokeOpacity=".35" strokeWidth="2" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={`l${i}`} d={`M146 ${178 + i * 22}c30-5 62-2 92 10`} stroke="var(--muted-foreground)" strokeOpacity={i === 0 ? 0.5 : 0.22} strokeWidth={i === 0 ? 5 : 3} strokeLinecap="round" />
        ))}
        {/* right page: mini checklist */}
        {[0, 1, 2].map((i) => (
          <g key={`c${i}`} transform={`translate(292 ${180 + i * 40})`}>
            <rect width="20" height="20" rx="6" fill={i < 2 ? "var(--primary)" : "var(--card)"} stroke="var(--primary)" strokeOpacity={i < 2 ? 1 : 0.4} />
            {i < 2 && <path d="M5 10.5l3.5 3.5L15 7" stroke="var(--primary-foreground)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
            <rect x="30" y="6" width={i === 1 ? 52 : 70} height="8" rx="4" fill="var(--muted-foreground)" fillOpacity=".25" />
          </g>
        ))}
      </g>

      {/* guide star above the book */}
      <g transform="translate(262 96)">
        <circle r="34" fill="var(--primary)" />
        <path d="M0-22l5 16 16 6-16 6-5 16-5-16-16-6 16-6z" fill="var(--primary-foreground)" />
        <circle r="4.5" fill="var(--accent)" />
      </g>

      {/* score card */}
      <g transform="translate(392 70)" filter="url(#ha-shadow)">
        <rect width="112" height="92" rx="20" fill="var(--card)" stroke="var(--border)" />
        <circle cx="34" cy="46" r="20" stroke="var(--muted)" strokeWidth="7" />
        <circle cx="34" cy="46" r="20" stroke="var(--primary)" strokeWidth="7" strokeDasharray="100 126" strokeLinecap="round" transform="rotate(-90 34 46)" />
        <rect x="64" y="34" width="34" height="9" rx="4.5" fill="var(--primary)" fillOpacity=".8" />
        <rect x="64" y="50" width="26" height="7" rx="3.5" fill="var(--muted-foreground)" fillOpacity=".3" />
      </g>

      {/* timer chip */}
      <g transform="translate(24 76)" filter="url(#ha-shadow)">
        <rect width="128" height="52" rx="26" fill="var(--card)" stroke="var(--border)" />
        <circle cx="26" cy="26" r="14" fill="var(--accent-soft)" />
        <circle cx="26" cy="27" r="7" stroke="var(--accent)" strokeWidth="2.4" />
        <path d="M26 23.5v3.8l2.4 1.6M23.5 17.5h5" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="50" y="17" width="58" height="8" rx="4" fill="var(--foreground)" fillOpacity=".7" />
        <rect x="50" y="30" width="40" height="6" rx="3" fill="var(--muted-foreground)" fillOpacity=".3" />
      </g>

      {/* pillar badges */}
      {[
        { x: 40, y: 300, c: "var(--primary)", d: "M-9 2l9-5 9 5-9 5zM-5 4v5c3 2 7 2 10 0V4" },
        { x: 120, y: 384, c: "var(--danger)", d: "M0 8s-9-5.5-9-11a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 5.5-9 11-9 11z" },
        { x: 408, y: 380, c: "var(--accent)", d: "M0-9v18M-8-4h16M-8-4l-3 8h6zM8-4l-3 8h6z" },
        { x: 474, y: 262, c: "var(--success)", d: "M-6-8h8l5 5v11h-13zM2-8v5h5" },
      ].map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y})`} filter="url(#ha-shadow)">
          <rect x="-26" y="-26" width="52" height="52" rx="16" fill="var(--card)" stroke="var(--border)" />
          <path d={b.d} stroke={b.c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}

      {/* sparkles */}
      {[
        [196, 40, 5],
        [480, 186, 4],
        [70, 210, 3.5],
        [330, 410, 4],
      ].map(([x, y, r], i) => (
        <path key={i} d={`M${x} ${y - r * 2}l${r * 0.6} ${r * 1.4} ${r * 1.4} ${r * 0.6}-${r * 1.4} ${r * 0.6}-${r * 0.6} ${r * 1.4}-${r * 0.6}-${r * 1.4}-${r * 1.4}-${r * 0.6} ${r * 1.4}-${r * 0.6}z`} fill="var(--accent)" fillOpacity=".7" />
      ))}
    </svg>
  );
}

/** Icon "stack" for section, category and exam headers: tilted tiles, the icon, and orbiting dots. */
export function IconArt({ icon, section, className, children }: { icon?: string | null; section?: string; className?: string; children?: ReactNode }) {
  return (
    <div className={cn("relative mx-auto aspect-square w-full max-w-[15rem]", className)} aria-hidden>
      <div className="absolute inset-[6%] rounded-full border border-dashed border-primary/25" />
      <div className="absolute inset-[20%] rounded-full border border-accent/30" />
      <div className="absolute inset-[24%] rotate-[-10deg] rounded-[1.4rem] bg-accent-soft shadow-soft" />
      <div className="absolute inset-[24%] rotate-[8deg] rounded-[1.4rem] bg-secondary shadow-soft" />
      <div className="absolute inset-[24%] grid place-items-center rounded-[1.4rem] bg-primary text-primary-foreground shadow-float">
        {children ?? <Icon name={icon ?? null} section={section} className="size-[38%]" />}
      </div>
      <span className="absolute left-[10%] top-[18%] size-3 rounded-full bg-accent" />
      <span className="absolute bottom-[14%] right-[12%] size-4 rounded-full bg-primary/70" />
      <span className="absolute right-[6%] top-[38%] size-2 rounded-full bg-primary/40" />
      <span className="absolute bottom-[30%] left-[4%] size-2.5 rounded-full bg-accent/60" />
    </div>
  );
}

/** Friendly empty state with a small illustration. */
export function EmptyArt({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center">
      <svg viewBox="0 0 120 90" className="w-32" aria-hidden fill="none">
        <ellipse cx="60" cy="80" rx="44" ry="6" fill="var(--muted)" />
        <rect x="24" y="14" width="72" height="58" rx="12" fill="var(--secondary)" stroke="var(--border)" />
        <rect x="34" y="26" width="34" height="6" rx="3" fill="var(--primary)" fillOpacity=".55" />
        <rect x="34" y="38" width="52" height="5" rx="2.5" fill="var(--muted-foreground)" fillOpacity=".25" />
        <rect x="34" y="48" width="44" height="5" rx="2.5" fill="var(--muted-foreground)" fillOpacity=".25" />
        <circle cx="92" cy="18" r="11" fill="var(--accent)" />
        <path d="M88 18h8M92 14v8" stroke="var(--on-accent)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <p className="font-display text-xl text-brand-deep">{title}</p>
      {text && <p className="max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action}
    </div>
  );
}

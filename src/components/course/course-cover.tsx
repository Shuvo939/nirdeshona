import { useId } from "react";

import { publicUrl } from "@/lib/storage/url";
import { cn } from "@/lib/utils";

/*
 * Course cover: the uploaded image, or a generated illustration (drafting grid, stacked
 * books and a guide star) tinted from a small set of token-based palettes picked by the slug.
 */
const PALETTES = [
  ["var(--primary)", "var(--accent)"],
  ["var(--brand-deep)", "var(--primary)"],
  ["var(--primary)", "var(--success)"],
  ["var(--accent)", "var(--primary)"],
] as const;

function pick(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function CourseCover({ title, coverKey, seed, className }: { title: string; coverKey: string | null; seed: string; className?: string }) {
  // Unique per drawing: one page may show the same cover twice, and gradients are found by id.
  const id = `cc${useId()}`;
  const url = publicUrl(coverKey);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" loading="lazy" className={cn("w-full object-cover", className)} />;
  }
  const n = pick(seed);
  const [a, b] = PALETTES[n % PALETTES.length];
  return (
    <div className={cn("relative w-full overflow-hidden bg-secondary", className)} aria-hidden>
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
          <pattern id={`${id}g`} width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M16 0H0V16" fill="none" stroke="white" strokeOpacity=".08" />
          </pattern>
        </defs>
        <rect width="320" height="180" fill={`url(#${id})`} />
        <rect width="320" height="180" fill={`url(#${id}g)`} />
        <circle cx={260 - (n % 40)} cy="30" r="70" fill="white" fillOpacity=".07" />
        <circle cx={40 + (n % 30)} cy="170" r="60" fill="white" fillOpacity=".06" />
        {/* stacked books */}
        <g transform="translate(196 92)">
          <rect x="0" y="44" width="96" height="16" rx="4" fill="white" fillOpacity=".92" />
          <rect x="8" y="28" width="84" height="16" rx="4" fill="white" fillOpacity=".75" />
          <rect x="2" y="12" width="90" height="16" rx="4" fill="white" fillOpacity=".55" />
          <rect x="10" y="48" width="4" height="8" rx="1" fill={a} />
          <rect x="18" y="32" width="4" height="8" rx="1" fill={b} />
        </g>
        <g transform="translate(250 58)">
          <circle r="16" fill="white" />
          <path d="M0-10l2.4 7.6L10 0l-7.6 2.4L0 10l-2.4-7.6L-10 0l7.6-2.4z" fill={a} />
        </g>
      </svg>
      <p className="absolute bottom-3 left-4 right-28 line-clamp-2 font-display text-lg leading-snug text-white drop-shadow-sm">{title}</p>
    </div>
  );
}

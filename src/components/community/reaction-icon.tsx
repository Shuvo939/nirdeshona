import { useId } from "react";

import type { Reaction } from "@/lib/community/reaction-kinds";

/*
 * Round, filled reaction icons (the Facebook-style look): a gradient disc with a white glyph,
 * or a face for haha / wow / sad. Pure SVG, so it is crisp at any size and the same on every
 * phone — never a system emoji. Colours come from the --rx-* tokens in globals.css.
 */
export function ReactionIcon({ type, size = 20, className = "" }: { type: Reaction; size?: number; className?: string }) {
  const id = useId().replace(/[:«»]/g, "");
  const g = (name: string) => `${id}-${name}`;
  const stop = (v: string) => ({ stopColor: `var(${v})` });
  const fill = (v: string) => ({ fill: `var(${v})` });
  const stroke = (v: string) => ({ stroke: `var(${v})` });
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={g("like")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={stop("--rx-like-1")} />
          <stop offset="1" style={stop("--rx-like-2")} />
        </linearGradient>
        <linearGradient id={g("love")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={stop("--rx-love-1")} />
          <stop offset="1" style={stop("--rx-love-2")} />
        </linearGradient>
        <linearGradient id={g("helpful")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={stop("--rx-helpful-1")} />
          <stop offset="1" style={stop("--rx-helpful-2")} />
        </linearGradient>
        <linearGradient id={g("face")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={stop("--rx-face-1")} />
          <stop offset="1" style={stop("--rx-face-2")} />
        </linearGradient>
      </defs>

      {type === "like" && (
        <>
          <circle cx="20" cy="20" r="20" fill={`url(#${g("like")})`} />
          <path
            fill="white"
            d="M11 18.2h3.6c.6 0 1 .4 1 1v9.6c0 .6-.4 1-1 1H11c-.6 0-1-.4-1-1v-9.6c0-.6.4-1 1-1Zm6.4.4 4.2-6.9c.5-.9 1.7-1.2 2.5-.6.7.4 1 1.3.8 2.1l-1.1 4.2h5.4c1.5 0 2.6 1.4 2.3 2.9l-1.6 7.6c-.3 1.2-1.3 2-2.5 2h-8.9c-.6 0-1.1-.5-1.1-1.1v-10.2Z"
          />
        </>
      )}

      {type === "love" && (
        <>
          <circle cx="20" cy="20" r="20" fill={`url(#${g("love")})`} />
          <path
            fill="white"
            d="M20 30.2s-9.6-5.7-9.6-12.3c0-3 2.3-5.3 5.2-5.3 1.9 0 3.5 1 4.4 2.5.9-1.5 2.5-2.5 4.4-2.5 2.9 0 5.2 2.3 5.2 5.3 0 6.6-9.6 12.3-9.6 12.3Z"
          />
        </>
      )}

      {type === "helpful" && (
        <>
          <circle cx="20" cy="20" r="20" fill={`url(#${g("helpful")})`} />
          <path fill="white" d="M20 9.5c-4.4 0-7.8 3.4-7.8 7.6 0 2.6 1.3 4.6 3.1 6 .7.6 1.1 1.3 1.1 2.1v.9h7.2v-.9c0-.8.4-1.5 1.1-2.1 1.8-1.4 3.1-3.4 3.1-6 0-4.2-3.4-7.6-7.8-7.6Z" />
          <rect x="16.4" y="27.6" width="7.2" height="1.9" rx=".9" fill="white" />
          <rect x="17.4" y="30.3" width="5.2" height="1.9" rx=".9" fill="white" />
        </>
      )}

      {(type === "haha" || type === "wow" || type === "sad") && <circle cx="20" cy="20" r="20" fill={`url(#${g("face")})`} />}

      {type === "haha" && (
        <>
          <path fill="none" style={stroke("--rx-ink")} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M10.6 13.2l4.6 2.8-4.6 2.8M29.4 13.2l-4.6 2.8 4.6 2.8" />
          <path style={fill("--rx-mouth")} d="M9.6 22.6c0-.7.6-1.2 1.3-1.2h18.2c.7 0 1.3.5 1.3 1.2 0 5.8-4.7 10.4-10.4 10.4S9.6 28.4 9.6 22.6Z" />
          <path style={fill("--rx-tongue")} d="M14.2 29.6c1.6-1.7 3.6-2.6 5.8-2.6s4.2.9 5.8 2.6c-1.6 1.4-3.6 2.2-5.8 2.2s-4.2-.8-5.8-2.2Z" />
        </>
      )}

      {type === "wow" && (
        <>
          <path fill="none" style={stroke("--rx-brow")} strokeWidth="1.6" strokeLinecap="round" d="M11.6 11.8c1.2-1.3 3-1.6 4.5-.9M28.4 11.8c-1.2-1.3-3-1.6-4.5-.9" />
          <ellipse cx="14" cy="17.4" rx="2.2" ry="2.8" style={fill("--rx-ink")} />
          <ellipse cx="26" cy="17.4" rx="2.2" ry="2.8" style={fill("--rx-ink")} />
          <ellipse cx="20" cy="27.6" rx="4" ry="5" style={fill("--rx-mouth")} />
        </>
      )}

      {type === "sad" && (
        <>
          <path fill="none" style={stroke("--rx-brow")} strokeWidth="1.6" strokeLinecap="round" d="M10.8 15c1.7-.3 3.4-1.2 4.6-2.6M29.2 15c-1.7-.3-3.4-1.2-4.6-2.6" />
          <ellipse cx="14.4" cy="19.6" rx="2.1" ry="2.5" style={fill("--rx-ink")} />
          <ellipse cx="25.6" cy="19.6" rx="2.1" ry="2.5" style={fill("--rx-ink")} />
          <path fill="none" style={stroke("--rx-mouth")} strokeWidth="2" strokeLinecap="round" d="M15.2 29.4c2.8-2.6 6.8-2.6 9.6 0" />
          <path style={fill("--rx-tear")} d="M29.6 22.6c1.3 2 2.2 3.4 2.2 4.6a2.2 2.2 0 0 1-4.4 0c0-1.2.9-2.6 2.2-4.6Z" />
        </>
      )}
    </svg>
  );
}

/** The top reactions as overlapping discs, most used first (the summary next to the count). */
export function ReactionStack({ kinds, size = 18 }: { kinds: Reaction[]; size?: number }) {
  return (
    <span className="flex -space-x-1">
      {kinds.map((r, i) => (
        <span key={r} style={{ zIndex: kinds.length - i }} className="relative flex rounded-full ring-2 ring-card">
          <ReactionIcon type={r} size={size} />
        </span>
      ))}
    </span>
  );
}

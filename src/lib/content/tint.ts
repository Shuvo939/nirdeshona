/*
 * Quiet colour per area, used only on small icon chips (classes `.tint-*` in globals.css).
 * The site stays black & white; these give each section a recognisable, soft accent.
 */
export const TINTS = ["tint-blue", "tint-green", "tint-amber", "tint-violet", "tint-teal", "tint-rose"] as const;

const BY_KEY: Record<string, (typeof TINTS)[number]> = {
  education: "tint-blue",
  article: "tint-blue",
  exam: "tint-violet",
  document: "tint-teal",
  course: "tint-green",
  quote: "tint-rose",
  health: "tint-green",
  perspective: "tint-amber",
  rights: "tint-violet",
  legal: "tint-violet",
  documents: "tint-teal",
  quotes: "tint-rose",
  blog: "tint-rose",
};

/** Tint for a section/area slug; unknown slugs get a stable colour from the list. */
export function tintOf(key: string | null | undefined, fallback = 0): string {
  if (key && BY_KEY[key]) return BY_KEY[key];
  let h = fallback;
  for (const ch of key ?? "") h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

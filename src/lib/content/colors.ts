/*
 * The editor's colour palette (pure, shared by the editor, the public renderer and tests).
 * Markdown has no colours, so coloured text is stored as a link with a private scheme:
 * `[text](color:blue)` and `[text](mark:yellow)`. The site renders those as styled spans (never as
 * links); only names from this list are accepted, and the actual colours live in globals.css
 * (`.nd-c-*`, `.nd-hl-*`) so they follow light and dark mode.
 */
export const TEXT_COLORS = ["gray", "red", "orange", "green", "blue", "purple"] as const;
export const HIGHLIGHTS = ["yellow", "green", "blue", "pink", "purple"] as const;
export type TextColor = (typeof TEXT_COLORS)[number];
export type Highlight = (typeof HIGHLIGHTS)[number];

/** `color:blue` / `mark:yellow` → its kind and name; null for anything else. */
export function parseColorHref(href: string | null | undefined): { kind: "color" | "mark"; name: string } | null {
  const m = /^(color|mark):([a-z]+)$/.exec(href ?? "");
  if (!m) return null;
  const kind = m[1] as "color" | "mark";
  const ok = kind === "color" ? (TEXT_COLORS as readonly string[]).includes(m[2]) : (HIGHLIGHTS as readonly string[]).includes(m[2]);
  return ok ? { kind, name: m[2] } : null;
}

export const colorClass = (kind: "color" | "mark", name: string) => (kind === "color" ? `nd-c-${name}` : `nd-hl-${name}`);
